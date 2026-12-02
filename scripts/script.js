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

  const loadCategories = async () => {
    try {
      const categories = await fetchCategories();
      categoriesList.replaceChildren(...categories.map(createCategory));
    } catch (error) {
      console.error("Не удалось загрузить категории:", error);
    } finally {
      categoriesList.removeAttribute("aria-busy");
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

handleBurger();
handleHeaderScroll();
handleScrollTop();
