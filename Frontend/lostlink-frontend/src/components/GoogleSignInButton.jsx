import { useEffect, useRef } from "react";
import { api, setToken } from "../api";

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || "";
const SCRIPT_SRC = "https://accounts.google.com/gsi/client";

function loadGoogleScript() {
  if (window.google?.accounts?.id) return Promise.resolve();

  return new Promise((resolve, reject) => {
    let script = document.querySelector(`script[src="${SCRIPT_SRC}"]`);

    if (!script) {
      script = document.createElement("script");
      script.src = SCRIPT_SRC;
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
    }

    script.addEventListener("load", resolve, { once: true });
    script.addEventListener(
      "error",
      () => reject(new Error("Could not load Google sign-in. Check your internet.")),
      { once: true },
    );
  });
}

// Shows the official "Sign in with Google" button.
// Renders nothing when VITE_GOOGLE_CLIENT_ID is not set, so the app still works.
export default function GoogleSignInButton({ onAuthed, onError }) {
  const buttonRef = useRef(null);
  const handlers = useRef({ onAuthed, onError });

  useEffect(() => {
    handlers.current = { onAuthed, onError };
  });

  useEffect(() => {
    if (!CLIENT_ID) return undefined;

    let cancelled = false;

    loadGoogleScript()
      .then(() => {
        if (cancelled || !buttonRef.current) return;

        window.google.accounts.id.initialize({
          client_id: CLIENT_ID,
          callback: async (response) => {
            try {
              const data = await api.post("/auth/google", {
                credential: response.credential,
              });
              setToken(data.token);
              handlers.current.onAuthed(data.user);
            } catch (err) {
              handlers.current.onError(err.message);
            }
          },
        });

        window.google.accounts.id.renderButton(buttonRef.current, {
          theme: "outline",
          size: "large",
          text: "continue_with",
          width: 280,
        });
      })
      .catch((err) => handlers.current.onError(err.message));

    return () => {
      cancelled = true;
    };
  }, []);

  if (!CLIENT_ID) return null;

  return (
    <div className="google-signin">
      <div ref={buttonRef} />
      <p className="field-hint">or use your email</p>
    </div>
  );
}
