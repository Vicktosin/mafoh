"use client";
import { forwardRef, useState } from "react";
import { Icon } from "@mafoh/ui";

type Props = Omit<React.InputHTMLAttributes<HTMLInputElement>, "type"> & { grow?: boolean };

/** A password box with an eye button: tap it to see what you typed, tap again to hide it. Use it for every secret. */
export const PasswordInput = forwardRef<HTMLInputElement, Props>(function PasswordInput({ style, className, grow, ...rest }, ref) {
  const [show, setShow] = useState(false);
  return (
    <span style={{ position: "relative", display: "block", ...(grow ? { flex: 1, minWidth: 0 } : {}) }}>
      <input ref={ref} {...rest} type={show ? "text" : "password"} className={className ?? "inp"} style={{ ...style, paddingRight: 48, width: "100%" }} />
      <button
        type="button"
        onClick={() => setShow((v) => !v)}
        aria-label={show ? "Hide password" : "Show password"}
        aria-pressed={show}
        style={{ position: "absolute", right: 4, top: "50%", transform: "translateY(-50%)", width: 40, height: 40, display: "grid", placeItems: "center", background: "none", border: 0, color: "var(--fg-soft)", cursor: "pointer" }}
      >
        <Icon name={show ? "eyeOff" : "eye"} size={20} />
      </button>
    </span>
  );
});
