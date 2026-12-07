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
    const options = {
      rootMargin: "-100px 0px 0px 0px",
      threshold: 0,
    };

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

  if (!scrollTopBtn) {
    return;
  }

  scrollTopBtn.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  window.addEventListener("scroll", () => {
    scrollTopBtn.classList.toggle("scroll-top--visible", window.scrollY > 400);
  });
};

const CATEGORIES_URL = "./data/categories.json";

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

      if (!Array.isArray(categories)) {
        throw new Error("Ожидался массив категорий");
      }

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

const form = document.querySelector(".mailing__form");
const result = document.querySelector(".mailing__message");

if (form && result) {
  const controls = [...form.querySelectorAll("input")];
  let submitted = false;

  const customRules = {
    birth(input) {
      if (!input.value) return "";
      const date = new Date(input.value);
      const minAge = new Date();
      minAge.setFullYear(minAge.getFullYear() - 14);
      if (date > new Date()) return "Дата не может быть в будущем";
      if (date > minAge) return "Подписка доступна с 14 лет";
      return "";
    },
  };

  const getMessage = (input) => {
    const v = input.validity;
    if (v.valueMissing) {
      return input.type === "radio" ? "Выберите вариант" : "Заполните поле";
    }
    if (v.typeMismatch) return "Введите корректный e-mail";
    if (v.tooShort) return `Минимум ${input.minLength} символа`;
    if (v.patternMismatch) return "Допустимы только буквы";
    return input.validationMessage;
  };

  const validate = (input) => {
    input.setCustomValidity(customRules[input.name]?.(input) ?? "");
    const message = input.validity.valid ? "" : getMessage(input);

    const error = document.getElementById(`${input.name}-error`);
    if (error) error.textContent = message;

    controls
      .filter((c) => c.name === input.name)
      .forEach((c) => {
        if (message) c.setAttribute("aria-invalid", "true");
        else c.removeAttribute("aria-invalid");
      });

    return !message;
  };

  const onFieldEvent = (e) => {
    if (submitted && e.target.name) validate(e.target);
  };

  form.addEventListener("input", onFieldEvent);
  form.addEventListener("change", onFieldEvent);
  form.addEventListener("focusout", onFieldEvent);

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    submitted = true;

    const invalid = controls.filter((c) => !validate(c));
    if (invalid.length) {
      result.textContent = "";
      invalid[0].focus();
      return;
    }

    const raw = Object.fromEntries(new FormData(form));
    const data = {
      name: raw.name.trim(),
      email: raw.email.trim().toLowerCase(),
      birth: raw.birth,
      interest: raw.interest,
      subscribed: true,
    };

    const submitBtn = form.querySelector(".mailing__submit");
    submitBtn.disabled = true;

    const preview = form.querySelector(".mailing__preview");
    if (preview) {
      preview.textContent = JSON.stringify(data, null, 2);
      preview.hidden = false;
    }
    console.log(data);
    result.textContent = "Вы подписаны. Спасибо!";
    form.reset();
    submitted = false;
    submitBtn.disabled = false;
  });
}

handleBurger();
handleHeaderScroll();
handleScrollTop();
