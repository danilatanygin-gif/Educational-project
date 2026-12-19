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
const SESSION_URL = "./api/session.php";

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

  const showGuestLoginPrompt = () => {
    if (!messageEl) return;
    messageEl.textContent = "";
    const text = document.createTextNode("Чтобы оформить подписку, ");
    const link = document.createElement("a");
    link.className = "mailing__link";
    link.href = "account.html";
    link.textContent = "войдите в личный кабинет";
    const dot = document.createTextNode(".");
    messageEl.append(text, link, dot);
    messageEl.style.color = "#d32f2f";
  };

  const getMessage = (input) => {
    const v = input.validity;
    if (v.valueMissing)
      return input.type === "radio" ? "Выберите вариант" : "Заполните поле";
    if (v.typeMismatch) return "Введите корректный e-mail";
    if (v.tooShort) return `Минимум ${input.minLength} символа`;
    if (v.patternMismatch)
      return "Допустимы только буквы, пробелы, дефис и апостроф";
    return input.validationMessage || "Некорректное значение";
  };

  const validateField = (input) => {
    if (input.name === "birth" && input.value) {
      const date = new Date(input.value);
      const today = new Date();
      const minAge = new Date();
      minAge.setFullYear(today.getFullYear() - 14);

      today.setHours(0, 0, 0, 0);
      date.setHours(0, 0, 0, 0);
      minAge.setHours(0, 0, 0, 0);

      if (date > today) {
        input.setCustomValidity("Дата не может быть в будущем");
      } else if (date > minAge) {
        input.setCustomValidity("Подписка доступна с 14 лет");
      } else {
        input.setCustomValidity("");
      }
    } else {
      input.setCustomValidity("");
    }

    const message = input.validity.valid ? "" : getMessage(input);
    const fieldName = input.name;
    const errorEl = document.getElementById(`${fieldName}-error`);

    if (errorEl) errorEl.textContent = message;

    if (fieldName === "interest") {
      form.querySelectorAll('input[name="interest"]').forEach((r) => {
        r.setAttribute("aria-invalid", message ? "true" : "false");
      });
    } else {
      input.setAttribute("aria-invalid", message ? "true" : "false");
    }

    return !message;
  };

  const setError = (fieldName, message) => {
    const errorEl = document.getElementById(`${fieldName}-error`);
    if (errorEl) errorEl.textContent = message;

    if (fieldName === "interest") {
      form
        .querySelectorAll('input[name="interest"]')
        .forEach((r) => r.setAttribute("aria-invalid", "true"));
    } else {
      const input = getInput(fieldName);
      if (input) input.setAttribute("aria-invalid", "true");
    }
  };

  const clearError = (fieldName) => {
    const errorEl = document.getElementById(`${fieldName}-error`);
    if (errorEl) errorEl.textContent = "";

    if (fieldName === "interest") {
      form
        .querySelectorAll('input[name="interest"]')
        .forEach((r) => r.removeAttribute("aria-invalid"));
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
        if (serverRejected.has(fieldName)) {
          validateField(input);
          if (input.validity.valid) {
            serverRejected.delete(fieldName);
            clearError(fieldName);
          }
        } else {
          validateField(input);
        }
      };
      input.addEventListener("input", handler);
      input.addEventListener("change", handler);
    });
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    if (previewEl) previewEl.hidden = true;

    clearAllErrors();
    serverRejected.clear();

    const inputsToValidate = form.querySelectorAll("input, select, textarea");
    let isValid = true;
    let firstInvalid = null;

    inputsToValidate.forEach((input) => {
      if (!validateField(input)) {
        isValid = false;
        if (!firstInvalid) firstInvalid = input;
      }
    });

    if (!isValid) {
      if (firstInvalid) firstInvalid.focus();
      return;
    }

    const submitBtn = form.querySelector(".mailing__submit");
    if (submitBtn) submitBtn.disabled = true;

    const interestInput = form.querySelector('input[name="interest"]:checked');
    const data = {
      name: form.querySelector('[name="name"]').value.trim(),
      email: form.querySelector('[name="email"]').value.trim().toLowerCase(),
      birth: form.querySelector('[name="birth"]').value,
      interest: interestInput ? interestInput.value : null,
    };

    try {
      const sessionResponse = await fetch(SESSION_URL, {
        method: "GET",
        credentials: "same-origin",
        cache: "no-store",
        headers: { Accept: "application/json" },
      });

      if (!sessionResponse.ok) {
        if (messageEl) {
          messageEl.textContent =
            "Не удалось проверить сессию. Попробуйте позже.";
          messageEl.style.color = "#d32f2f";
        }
        return;
      }

      const session = await sessionResponse.json();

      if (!session.authenticated || !session.csrf_token) {
        showGuestLoginPrompt();
        return;
      }

      const response = await fetch(SUBSCRIBE_URL, {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-Token": session.csrf_token,
          Accept: "application/json",
        },
        body: JSON.stringify(data),
      });

      const contentType = response.headers.get("content-type");
      let result = {};
      if (contentType && contentType.includes("application/json")) {
        result = await response.json();
      }

      if (response.status === 401) {
        showGuestLoginPrompt();
        return;
      }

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
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  });
});
