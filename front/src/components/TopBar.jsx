import React, { useEffect, useRef, useState } from "react";
import { LayoutDashboardIcon, LogOutIcon, UserRoundIcon } from "lucide-react";
import { BrandMark } from "./BrandMark";
const LOGOUT_HOLD_DURATION_MS = 1500;
export function TopBar({
  view,
  signedIn,
  accountName,
  workspaceView,
  onNavigate,
  onLogin,
  onLogout,
}) {
  const [logoutHoldProgress, setLogoutHoldProgress] = useState(0);
  const logoutHoldTimer = useRef(null);
  const logoutHoldInterval = useRef(null);
  const stopLogoutHold = () => {
    clearTimeout(logoutHoldTimer.current);
    clearInterval(logoutHoldInterval.current);
    logoutHoldTimer.current = null;
    logoutHoldInterval.current = null;
    setLogoutHoldProgress(0);
  };
  useEffect(() => {
    clearTimeout(logoutHoldTimer.current);
    clearInterval(logoutHoldInterval.current);
    logoutHoldTimer.current = null;
    logoutHoldInterval.current = null;
    setLogoutHoldProgress(0);
  }, [signedIn]);
  useEffect(
    () => () => {
      clearTimeout(logoutHoldTimer.current);
      clearInterval(logoutHoldInterval.current);
    },
    [],
  );
  const startLogoutHold = () => {
    if (logoutHoldTimer.current) return;
    const startedAt = Date.now();
    setLogoutHoldProgress(0);
    logoutHoldInterval.current = setInterval(() => {
      setLogoutHoldProgress(
        Math.min(100, ((Date.now() - startedAt) / LOGOUT_HOLD_DURATION_MS) * 100),
      );
    }, 50);
    logoutHoldTimer.current = setTimeout(() => {
      clearInterval(logoutHoldInterval.current);
      logoutHoldInterval.current = null;
      logoutHoldTimer.current = null;
      setLogoutHoldProgress(100);
      onLogout();
    }, LOGOUT_HOLD_DURATION_MS);
  };
  return (
    <header className="sticky top-0 z-30 w-full bg-[#111] px-4 py-3 text-white shadow-md sm:px-7">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4">
        <button
          onClick={() => onNavigate("home")}
          className="rounded-md focus:outline-hidden focus:ring-2 focus:ring-white"
          aria-label="Go to homepage"
        >
          <BrandMark />
        </button>
        <nav
          className="hidden items-center gap-7 text-sm font-bold md:flex"
          aria-label="Main navigation"
        >
          <button
            className={view === "home" ? "text-[#f57696]" : ""}
            onClick={() => onNavigate("home")}
          >
            HOME
          </button>
          <button
            className={view === "archive" ? "text-[#f57696]" : ""}
            onClick={() => onNavigate("archive")}
          >
            RECIPES
          </button>
          {signedIn && workspaceView && (
            <button
              className={view === workspaceView ? "text-[#f57696]" : ""}
              onClick={() => onNavigate(workspaceView)}
            >
              <LayoutDashboardIcon className="mr-1 inline" size={15} />
              WORKSPACE
            </button>
          )}
        </nav>
        {signedIn ? (
          <div className="flex items-center gap-3">
            <span className="hidden items-center gap-2 text-sm font-bold sm:flex">
              <UserRoundIcon size={17} />
              {accountName}
            </span>
            <span className="group relative">
              <button
                type="button"
                aria-describedby="logout-hold-tooltip"
                onPointerDown={startLogoutHold}
                onPointerUp={stopLogoutHold}
                onPointerLeave={stopLogoutHold}
                onPointerCancel={stopLogoutHold}
                onKeyDown={(event) => {
                  if (event.key === " " || event.key === "Enter") {
                    event.preventDefault();
                    if (!event.repeat) startLogoutHold();
                  }
                }}
                onKeyUp={(event) => {
                  if (event.key === " " || event.key === "Enter") stopLogoutHold();
                }}
                onBlur={stopLogoutHold}
                onContextMenu={(event) => event.preventDefault()}
                className={`relative isolate overflow-hidden touch-none select-none rounded-xl border-2 border-white px-3 py-2 text-xs font-black focus:outline-hidden focus:ring-2 focus:ring-[#f57696] ${
                  logoutHoldProgress > 0 ? "text-white" : "bg-white text-black"
                }`}
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-0 -z-10 bg-red-600"
                  style={{
                    width: `${logoutHoldProgress}%`,
                    transition: "width 50ms linear",
                  }}
                />
                <span className="relative">
                  <LogOutIcon className="mr-1 inline" size={14} />
                  {logoutHoldProgress > 0 && logoutHoldProgress < 100
                    ? `LOGGING OUT ${Math.ceil(
                        (LOGOUT_HOLD_DURATION_MS / 1000) * (1 - logoutHoldProgress / 100),
                      )}s`
                    : "LOG OUT"}
                </span>
              </button>
              <span
                id="logout-hold-tooltip"
                role="tooltip"
                className="pointer-events-none invisible absolute right-0 top-full z-50 mt-2 whitespace-nowrap rounded-lg bg-white px-3 py-2 text-xs font-bold text-black opacity-0 shadow-lg transition-opacity group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100"
              >
                hold 1.5 seconds to log out
              </span>
            </span>
          </div>
        ) : (
          <button
            onClick={onLogin}
            className="rounded-xl bg-white px-5 py-2 text-sm font-black text-black shadow-[2px_2px_0_#f57696] focus:outline-hidden focus:ring-2 focus:ring-[#f57696]"
          >
            LOG IN
          </button>
        )}
      </div>
    </header>
  );
}
