(() => {
  const state = {
    user: null,
    csrfToken: null,
  };

  const status = document.querySelector("[data-auth-status]");
  const guestSection = document.querySelector("[data-auth-guest]");
  const userSection = document.querySelector("[data-auth-user]");

  const render = () => {
    if (guestSection) guestSection.hidden = Boolean(state.user);
    if (userSection) userSection.hidden = !state.user;

    const name = document.querySelector("[data-user-name]");
    const email = document.querySelector("[data-user-email]");

    if (name) name.textContent = state.user ? `Имя: ${state.user.name}` : "";
    if (email)
      email.textContent = state.user ? `E-mail: ${state.user.email}` : "";
  };

  const refresh = async () => {
    try {
      const response = await fetch("./api/session.php", {
        method: "GET",
        credentials: "same-origin",
        cache: "no-store",
        headers: { Accept: "application/json" },
      });
      const result = await response.json();

      if (!response.ok) throw new Error("Не удалось проверить сессию");

      state.user = result.user || null;
      state.csrfToken = result.csrf_token || null;
      render();

      return {
        authenticated: Boolean(state.user),
        user: state.user,
        csrfToken: state.csrfToken,
      };
    } catch (error) {
      if (status)
        status.textContent =
          "Не удалось связаться с сервером. Обновите страницу.";
      return null;
    }
  };

  const showErrors = (form, errors) => {
    form.querySelectorAll("[data-error-for]").forEach((element) => {
      element.textContent = "";
    });
    form.querySelectorAll('[aria-invalid="true"]').forEach((element) => {
      element.removeAttribute("aria-invalid");
    });

    Object.entries(errors || {}).forEach(([field, message]) => {
      const error = form.querySelector(`[data-error-for="${field}"]`);
      const input = form.elements.namedItem(field);

      if (error) error.textContent = message;
      if (input && "setAttribute" in input)
        input.setAttribute("aria-invalid", "true");
    });
  };

  document.querySelectorAll("[data-auth-form]").forEach((form) => {
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const button = form.querySelector('button[type="submit"]');
      const message = form.querySelector("[data-form-message]");
      const type = form.dataset.authForm;
      const endpoint =
        type === "register" ? "./api/register.php" : "./api/login.php";
      const data = Object.fromEntries(new FormData(form).entries());

      showErrors(form, {});
      if (message) message.textContent = "";
      if (button) button.disabled = true;

      try {
        await initialSession;
        const session = await refresh();
        if (!session || !session.csrfToken) {
          if (message)
            message.textContent = "Не удалось получить сессию. Попробуйте ещё раз.";
          return;
        }

        const response = await fetch(endpoint, {
          method: "POST",
          credentials: "same-origin",
          headers: {
            "Content-Type": "application/json",
            "X-CSRF-Token": session.csrfToken,
            Accept: "application/json",
          },
          body: JSON.stringify(data),
        });
        const result = await response.json();

        if (response.status === 422 && result.errors) {
          showErrors(form, result.errors);
          return;
        }

        if (!response.ok) {
          if (type === "login" && response.status === 401) {
            state.user = null;
            render();
          }
          if (message)
            message.textContent = result.error || "Не удалось выполнить запрос";
          return;
        }

        state.user = result.user;
        state.csrfToken = result.csrf_token;
        form.reset();
        render();
        if (status) status.textContent = result.message || "Готово";
      } catch (error) {
        if (message) message.textContent = "Ошибка сети. Попробуйте ещё раз.";
      } finally {
        if (button) button.disabled = false;
      }
    });
  });

  const logoutButton = document.querySelector("[data-logout]");

  if (logoutButton) {
    logoutButton.addEventListener("click", async () => {
      const session = await refresh();

      if (!session || !session.authenticated) return;

      logoutButton.disabled = true;

      try {
        const response = await fetch("./api/logout.php", {
          method: "POST",
          credentials: "same-origin",
          headers: {
            "Content-Type": "application/json",
            "X-CSRF-Token": session.csrfToken,
            Accept: "application/json",
          },
          body: JSON.stringify({}),
        });

        const result = await response.json();

        if (!response.ok) {
          if (status) status.textContent = result.error || "Не удалось выйти";
          return;
        }

        state.user = null;
        state.csrfToken = null;
        render();

        if (status) status.textContent = result.message;
      } catch (error) {
        if (status) status.textContent = "Ошибка сети. Попробуйте ещё раз.";
      } finally {
        logoutButton.disabled = false;
      }
    });
  }

  const initialSession = refresh();
  window.YankiAuth = { refresh };
})();
