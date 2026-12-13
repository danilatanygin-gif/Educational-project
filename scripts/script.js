const header = document.querySelector(".site-header__inner");

const handleBurger = () => {
  const burgerBtn = document.querySelector(".burger");
  if (!burgerBtn || !header) return;
  burgerBtn.addEventListener("click", () => {
    const isOpen = header.dataset.menuOpen !== "true";
    header.dataset.menuOpen = String(isOpen);
    burgerBtn.setAttribute("aria-expanded", String(isOpen));
    burgerBtn.setAttribute(
      "aria-label",
      isOpen ? "Закрыть меню" : "Открыть меню",
    );
  });
};

const handleHeaderScroll = () => {
  const firstBlock = document.querySelector(".hero");
  if (header && firstBlock) {
    const options = { rootMargin: "-100px 0px 0px 0px", threshold: 0 };
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) {
          header.classList.add("site-header__inner--is-scrolled");
        } else {
          header.classList.remove("site-header__inner--is-scrolled");
        }
      });
    }, options);
    observer.observe(firstBlock);
  }
};

const handleScrollTop = () => {
  const scrollTopBtn = document.querySelector(".scroll-top");
  if (!scrollTopBtn) return;
  scrollTopBtn.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
  window.addEventListener("scroll", () => {
    scrollTopBtn.classList.toggle("scroll-top--visible", window.scrollY > 400);
  });
};

const CATEGORIES_URL = "./api/categories.php";
const SUBSCRIBE_URL = "./api/subscribe.php";

const fetchCategories = async () => {
  const response = await fetch(CATEGORIES_URL);
  if (!response.ok) {
    throw new Error(`Сервер ответил ${response.status} ${response.statusText}`);
  }
  return response.json();
};

const categoriesList = document.querySelector("[data-categories-list]");
const categoriesStatus = document.querySelector("[data-categories-status]");
const categoriesRetry = document.querySelector("[data-categories-retry]");
const categoryTemplate = document.querySelector("#category-card-template");

if (categoriesList && categoriesStatus && categoriesRetry && categoryTemplate) {
  const createCategory = (category) => {
    const card = categoryTemplate.content.firstElementChild.cloneNode(true);
    card.querySelector(".category-card").href = category.url;
    card.querySelector(".category-card__name").textContent = category.title;
    card.querySelector(".category-card__image").src = category.img;
    return card;
  };

  const showStatus = (message, withRetry = false) => {
    categoriesStatus.textContent = message;
    categoriesRetry.hidden = !withRetry;
  };

  const loadCategories = async () => {
    categoriesList.setAttribute("aria-busy", "true");
    categoriesRetry.disabled = true;
    showStatus("Загрузка категорий…");
    try {
      const categories = await fetchCategories();
      if (!Array.isArray(categories))
        throw new Error("Ожидался массив категорий");
      categoriesList.replaceChildren(...categories.map(createCategory));
      showStatus(categories.length ? "" : "Категорий пока нет.");
    } catch (error) {
      console.error("Не удалось загрузить категории:", error);
      categoriesList.replaceChildren();
      showStatus("Не удалось загрузить категории.", true);
    } finally {
      categoriesList.removeAttribute("aria-busy");
      categoriesRetry.disabled = false;
    }
  };

  categoriesRetry.addEventListener("click", async () => {
    await loadCategories();
    if (categoriesRetry.hidden) {
      const categoriesTitle = document.querySelector("#categories-title");
      if (categoriesTitle) {
        categoriesTitle.setAttribute("tabindex", "-1");
        categoriesTitle.focus();
      }
    }
  });

  loadCategories();
}

document.addEventListener("DOMContentLoaded", () => {
  handleBurger();
  handleHeaderScroll();
  handleScrollTop();

  const form = document.querySelector(".mailing__form");
  if (!form) return;

  const fields = ["name", "email", "birth", "interest"];
  const messageEl = document.querySelector(".mailing__message");
  const previewEl = document.querySelector(".mailing__preview");

  const getInput = (fieldName) => form.querySelector(`[name="${fieldName}"]`);

  const serverRejected = new Set();

  const setError = (fieldName, message) => {
    const errorEl = document.getElementById(`${fieldName}-error`);
    if (errorEl) errorEl.textContent = message;

    if (fieldName === "interest") {
      form.querySelectorAll('input[name="interest"]').forEach((r) => {
        r.setAttribute("aria-invalid", "true");
      });
    } else {
      const input = getInput(fieldName);
      if (input) input.setAttribute("aria-invalid", "true");
    }
  };

  const clearError = (fieldName) => {
    const errorEl = document.getElementById(`${fieldName}-error`);
    if (errorEl) errorEl.textContent = "";

    if (fieldName === "interest") {
      form.querySelectorAll('input[name="interest"]').forEach((r) => {
        r.removeAttribute("aria-invalid");
      });
    } else {
      const input = getInput(fieldName);
      if (input) input.removeAttribute("aria-invalid");
    }
  };

  const clearAllErrors = () => {
    fields.forEach(clearError);
    if (messageEl) messageEl.textContent = "";
  };

  fields.forEach((fieldName) => {
    const inputs = form.querySelectorAll(`[name="${fieldName}"]`);
    inputs.forEach((input) => {
      const handler = () => {
        serverRejected.delete(fieldName);
        clearError(fieldName);
      };
      input.addEventListener("input", handler);
      input.addEventListener("change", handler);
    });
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    clearAllErrors();
    serverRejected.clear();

    const interestInput = form.querySelector('input[name="interest"]:checked');
    const data = {
      name: form.querySelector('[name="name"]').value,
      email: form.querySelector('[name="email"]').value,
      birth: form.querySelector('[name="birth"]').value,
      interest: interestInput ? interestInput.value : null,
    };

    try {
      const response = await fetch("./api/subscribe.php", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const result = await response.json();

      if (response.status === 422 && result.errors) {
        for (const [field, message] of Object.entries(result.errors)) {
          setError(field, message);
          serverRejected.add(field);
        }
        const firstErrorField = fields.find((f) => result.errors[f]);
        if (firstErrorField) {
          (firstErrorField === "interest"
            ? form.querySelector('input[name="interest"]')
            : getInput(firstErrorField)
          )?.focus();
        }
        return;
      }

      if (!response.ok) {
        if (messageEl) {
          messageEl.textContent =
            result.error || "Произошла ошибка при отправке. Попробуйте позже.";
          messageEl.style.color = "#d32f2f";
        }
        return;
      }

      form.reset();
      clearAllErrors();
      serverRejected.clear();

      if (messageEl) {
        messageEl.textContent = "Вы успешно подписались на рассылку!";
        messageEl.style.color = "#2e7d32";
      }
      if (previewEl) {
        previewEl.textContent = JSON.stringify(result, null, 2);
        previewEl.hidden = false;
      }
    } catch (error) {
      if (messageEl) {
        messageEl.textContent =
          "Ошибка сети. Проверьте подключение к интернету.";
        messageEl.style.color = "#d32f2f";
      }
      console.error("Form submission error:", error);
    }
  });
});
