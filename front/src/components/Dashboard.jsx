import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIcon,
  BellIcon,
  BookOpenCheckIcon,
  BookmarkIcon,
  CheckIcon,
  ClipboardListIcon,
  FilePlus2Icon,
  HeartIcon,
  LayoutDashboardIcon,
  TagsIcon,
  Trash2Icon,
  UsersRoundIcon,
} from "lucide-react";
import { useArchive } from "../contexts/ArchiveContext";
import { Archive } from "./Archive";
import { Feed } from "./Feed";
import { SubmissionForm } from "./SubmissionForm";
import { CategoryManager } from "./CategoryManager";
import { IngredientManager } from "./IngredientManager";
import { ActivityLog } from "./ActivityLog";
export function Dashboard({ role, onOpenRecipe }) {
  const { recipes, session, events, canView, categories, ingredientCategories, ingredients } =
    useArchive();
  const nav = getNavigation(role);
  const isBrowserReload = performance.getEntriesByType("navigation")[0]?.type === "reload";
  const [tab, setTab] = useState(() => {
    const savedTab = isBrowserReload ? sessionStorage.getItem(`culinary_dashboard_tab_${role}`) : null;
    return nav.some((item) => item.id === savedTab) ? savedTab : nav[0].id;
  });
  const [notice, setNotice] = useState("");
  const student = role === "student";
  const admin = role === "admin";
  const member = role === "member";
  const myName = session?.name ?? "";
  const mine = recipes.filter((recipe) => recipe.student === myName);
  const saved = recipes.filter((recipe) => recipe.savedBy.includes(myName) && canView(recipe));
  const liked = recipes.filter((recipe) => recipe.likedBy.includes(myName) && canView(recipe));
  const now = new Date();
  const isFirstSemester = now.getMonth() >= 8;
  const schoolYearStart = isFirstSemester ? now.getFullYear() : now.getFullYear() - 1;
  const academicSubtitle = `SY ${schoolYearStart}–${schoolYearStart + 1} · ${session?.student?.Course ?? "BSHM"} ${session?.student?.YearLevel ?? "—"} · ${isFirstSemester ? "First" : "Second"} Semester`;
  useEffect(() => {
    sessionStorage.setItem(`culinary_dashboard_tab_${role}`, tab);
  }, [role, tab]);
  const heading = admin
    ? "System administration"
    : student
      ? "Student dashboard"
      : member
        ? "My culinary space"
        : "Instructor dashboard";
  const workspace = admin
    ? "ADMINISTRATION"
    : student
      ? "STUDENT WORKSPACE"
      : member
        ? "MEMBER ACCOUNT"
        : "FACULTY WORKSPACE";
  const subtitle = admin
    ? "Maintain user accounts, recipe categories, and activity records."
    : student
      ? academicSubtitle
      : member
        ? "You can browse, like, save, and comment. Only enrolled students can post recipes."
        : "Review, grade, and archive student culinary work.";
  return (
    <main className="min-h-screen bg-[#fffafb]">
      <div className="mx-auto flex max-w-[1440px]">
        <aside className="sticky top-[68px] hidden h-[calc(100vh-68px)] w-64 shrink-0 self-start overflow-y-auto border-r-2 border-[#f57696] bg-white p-5 lg:block">
          <p className="mb-5 text-xs font-black tracking-widest text-neutral-500">
            {admin ? "SYSTEM CONTROL" : member ? "MY ACTIVITY" : student ? "MY WORK" : "OVERVIEW"}
          </p>
          <nav className="space-y-1" aria-label="Dashboard navigation">
            {nav.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => setTab(item.id)}
                  aria-current={tab === item.id}
                  className={`flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-sm font-bold ${tab === item.id ? "border-l-4 border-[#f57696] bg-[#fbd2dd]" : "hover:bg-neutral-100"}`}
                >
                  <Icon size={18} />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </aside>

        <div className="min-w-0 flex-1 p-4 sm:p-8">
          {notice && (
            <div className="mb-5 flex items-center gap-2 rounded-xl border-2 border-black bg-[#fbd2dd] p-3 text-sm font-bold">
              <CheckIcon size={18} />
              {notice}
            </div>
          )}

          <div className="mb-7 flex flex-wrap items-start justify-between gap-4 border-b border-[#f57696] pb-4">
            <div>
              <p className="eyebrow">{workspace}</p>
              <h1 className="page-title">{heading}</h1>
              <p className="text-sm text-neutral-600">{subtitle}</p>
            </div>
            {student && tab !== "submit" && (
              <button onClick={() => setTab("submit")} className="primary-action w-auto! px-4!">
                <FilePlus2Icon size={18} />
                Submit new output
              </button>
            )}
          </div>

          <nav
            className="sticky top-[68px] z-20 -mx-4 mb-6 flex flex-wrap gap-2 bg-[#fffafb] px-4 py-3 sm:-mx-8 sm:px-8 lg:hidden"
            aria-label="Section tabs"
          >
            {nav.map((item) => (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                aria-current={tab === item.id}
                className={`rounded-full border-2 border-black px-3 py-1.5 text-xs font-bold ${tab === item.id ? "bg-black text-white" : "bg-white"}`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {tab === "overview" && (
            <Overview
              role={role}
              counts={{
                mine: mine.length,
                saved: saved.length,
                liked: liked.length,
                pending: recipes.filter((recipe) => recipe.status === "Pending").length,
                events: events.length,
              }}
              onViewAll={() => setTab(admin ? "recipes" : "submissions")}
              onOpenRecipe={onOpenRecipe}
            />
          )}
          {tab === "notifications" && <NotificationsPage />}
          {tab === "submissions" && (
            <Archive
              title={student ? "My submissions" : "Recipe reviews"}
              caption={
                student
                  ? "Every output you have submitted, with its review status and remarks."
                  : "Approve or reject student submissions, then grade the approved work."
              }
              source={student ? mine : recipes}
              visibility="all"
              onOpenRecipe={onOpenRecipe}
            />
          )}
          {tab === "submit" &&
            (student ? <SubmissionForm onSubmitted={setNotice} /> : <FacultyStudents />)}
          {tab === "saved" && (
            <Archive
              title="Saved recipes"
              caption="Recipes you bookmarked for later."
              source={saved}
              onOpenRecipe={onOpenRecipe}
            />
          )}
          {tab === "liked" && (
            <Archive
              title="Liked recipes"
              caption="Recipes you have liked."
              source={liked}
              onOpenRecipe={onOpenRecipe}
            />
          )}
          {tab === "users" && <UserManagement onUpdate={setNotice} />}
          {tab === "recipes" && (
            <Archive
              title={member ? "Recipes" : "Recipe management"}
              caption={
                member
                  ? "Browse approved recipes, then like, save, or comment."
                  : "Every record in the archive, including pending, rejected, and inactive entries."
              }
              visibility={member ? "public" : "all"}
              onOpenRecipe={onOpenRecipe}
            />
          )}
          {tab === "categories" && (
            <div className="space-y-6">
              <CategoryManager onUpdate={setNotice} />
              <CategoryManager ingredient onUpdate={setNotice} />
              <IngredientManager />
            </div>
          )}
          {tab === "activity" && (
            <div className="space-y-8">
              <ActivityLog />
              <DuplicationLogTable onOpenRecipe={onOpenRecipe} />
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
function getNavigation(role) {
  if (role === "admin")
    return [
      { id: "overview", label: "Dashboard", icon: LayoutDashboardIcon },
      { id: "notifications", label: "Notifications", icon: BellIcon },
      { id: "users", label: "User management", icon: UsersRoundIcon },
      { id: "recipes", label: "Recipe management", icon: BookOpenCheckIcon },
      { id: "categories", label: "Category management", icon: TagsIcon },
      { id: "activity", label: "Activity log", icon: ActivityIcon },
    ];
  if (role === "member")
    return [
      { id: "overview", label: "Overview", icon: LayoutDashboardIcon },
      { id: "saved", label: "Saved recipes", icon: BookmarkIcon },
      { id: "liked", label: "Liked recipes", icon: HeartIcon },
    ];
  return [
    { id: "overview", label: "Dashboard", icon: LayoutDashboardIcon },
    { id: "notifications", label: "Notifications", icon: BellIcon },
    {
      id: "submissions",
      label: role === "student" ? "My submissions" : "Recipe reviews",
      icon: ClipboardListIcon,
    },
    {
      id: "submit",
      label: role === "student" ? "Submit output" : "Student management",
      icon: role === "student" ? FilePlus2Icon : UsersRoundIcon,
    },
    ...(role === "student" ? [{ id: "saved", label: "Saved recipes", icon: BookmarkIcon }] : []),
  ];
}
function NotificationsPage() {
  const { notifications, fetchNotifications, markNotificationRead, deleteNotification } = useArchive();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [savingId, setSavingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  useEffect(() => {
    let active = true;
    fetchNotifications()
      .catch((err) => {
        if (active) setError(err.message || "Unable to load notifications.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchNotifications]);
  const markRead = async (id) => {
    setSavingId(id);
    setError("");
    try {
      await markNotificationRead(id);
    } catch (err) {
      setError(err.message || "Unable to mark notification as read.");
    } finally {
      setSavingId(null);
    }
  };
  const removeNotification = async (id) => {
    setDeletingId(id);
    setError("");
    try {
      await deleteNotification(id);
    } catch (err) {
      setError(err.message || "Unable to delete notification.");
    } finally {
      setDeletingId(null);
    }
  };
  return (
    <section className="mx-auto max-w-4xl">
      <div className="mb-6">
        <p className="eyebrow">ACCOUNT UPDATES</p>
        <h2 className="page-title">Notifications</h2>
        <p className="mt-2 text-sm text-neutral-600">
          Review updates about your recipes, including any purge reason sent by faculty or an administrator.
        </p>
      </div>
      {error && (
        <p role="alert" className="mb-4 rounded-xl border border-red-300 bg-red-50 p-3 text-sm font-bold text-red-700">
          {error}
        </p>
      )}
      {loading ? (
        <p className="rounded-2xl border-2 border-[#fbd2dd] bg-white p-5 text-sm font-bold">
          Loading notifications...
        </p>
      ) : notifications.length ? (
        <div className="space-y-3">
          {notifications.map((notification) => {
            const unread = !notification.readAt;
            return (
              <article
                key={notification.id}
                className={`rounded-2xl border-2 p-5 ${unread ? "border-[#f57696] bg-white shadow-[4px_4px_0_#fbd2dd]" : "border-neutral-200 bg-neutral-50"}`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-black">{notification.title}</h3>
                      {unread && (
                        <span className="rounded-full bg-[#f57696] px-2 py-0.5 text-[10px] font-black uppercase">
                          New
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs font-bold text-neutral-600">
                      {notification.recipeTitle} ·{" "}
                      {new Date(notification.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {unread && (
                      <button
                        type="button"
                        onClick={() => markRead(notification.id)}
                        disabled={savingId !== null || deletingId !== null}
                        className="rounded-lg border-2 border-black px-3 py-1.5 text-xs font-black disabled:opacity-50"
                      >
                        {savingId === notification.id ? "Saving..." : "Mark as read"}
                      </button>
                    )}
                    <HoldDeleteNotification
                      disabled={savingId !== null || (deletingId !== null && deletingId !== notification.id)}
                      deleting={deletingId === notification.id}
                      onDelete={() => removeNotification(notification.id)}
                    />
                  </div>
                </div>
                <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-neutral-700">
                  {notification.message}
                </p>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="rounded-2xl border-2 border-dashed border-[#f57696] bg-white p-10 text-center">
          <BellIcon className="mx-auto mb-3 text-[#d65075]" />
          <p className="font-bold">You’re all caught up</p>
          <p className="mt-1 text-sm text-neutral-600">New account notifications will appear here.</p>
        </div>
      )}
    </section>
  );
}
function HoldDeleteNotification({ disabled, deleting, onDelete }) {
  const [progress, setProgress] = useState(0);
  const holdTimer = useRef(null);
  const holdInterval = useRef(null);
  const stopHold = () => {
    if (!holdTimer.current) return;
    clearTimeout(holdTimer.current);
    clearInterval(holdInterval.current);
    holdTimer.current = null;
    holdInterval.current = null;
    setProgress(0);
  };
  useEffect(
    () => () => {
      clearTimeout(holdTimer.current);
      clearInterval(holdInterval.current);
    },
    [],
  );
  const startHold = () => {
    if (disabled || deleting || holdTimer.current) return;
    const startedAt = Date.now();
    setProgress(0);
    holdInterval.current = setInterval(() => {
      setProgress(Math.min(100, ((Date.now() - startedAt) / 1500) * 100));
    }, 50);
    holdTimer.current = setTimeout(async () => {
      clearInterval(holdInterval.current);
      holdInterval.current = null;
      holdTimer.current = null;
      setProgress(100);
      try {
        await onDelete();
      } finally {
        setProgress(0);
      }
    }, 1500);
  };
  return (
    <button
      type="button"
      title="Hold to Delete"
      aria-label={deleting ? "Deleting notification" : "Hold to delete notification"}
      onPointerDown={startHold}
      onPointerUp={stopHold}
      onPointerLeave={stopHold}
      onPointerCancel={stopHold}
      onKeyDown={(event) => {
        if (event.key === " " || event.key === "Enter") {
          event.preventDefault();
          if (!event.repeat) startHold();
        }
      }}
      onKeyUp={(event) => {
        if (event.key === " " || event.key === "Enter") stopHold();
      }}
      onBlur={stopHold}
      onContextMenu={(event) => event.preventDefault()}
      disabled={disabled || deleting}
      className={`relative isolate overflow-hidden touch-none select-none rounded-lg border-2 border-[#a33] bg-[#ffe0e0] px-3 py-1.5 text-xs font-black disabled:cursor-not-allowed disabled:opacity-50 ${
        progress > 0 ? "text-black" : "text-[#bb2424]"
      }`}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 -z-10 bg-[#a33]"
        style={{ width: `${progress}%`, transition: "width 50ms linear" }}
      />
      <span className="relative inline-flex items-center gap-1">
        <Trash2Icon size={13} />
        {deleting
          ? "Deleting..."
          : progress > 0
            ? `Holding ${Math.max(0, (1.5 * (1 - progress / 100)).toFixed(1))}s`
            : "Hold 1.5s to delete"}
      </span>
    </button>
  );
}
function Overview({ role, counts, onViewAll, onOpenRecipe }) {
  const { recipes, session, isPublic, categoryName, fetchUsers } = useArchive();
  const [userStats, setUserStats] = useState({ total: 0, faculty: 0 });
  useEffect(() => {
    if (role !== "admin") return;
    fetchUsers().then((rows) => setUserStats({
      total: rows.length,
      faculty: rows.filter((user) => user.role === "Faculty").length,
    })).catch(() => setUserStats({ total: 0, faculty: 0 }));
  }, [fetchUsers, role]);
  const moderator = role === "faculty" || role === "admin";
  // Students see their own work; members see only the public archive; faculty and admin see everything.
  const recent =
    role === "student"
      ? recipes.filter((recipe) => recipe.student === session?.name)
      : role === "member"
        ? recipes.filter(isPublic)
        : recipes;
  const stats =
    role === "admin"
      ? [
          ["REGISTERED USERS", String(userStats.total), "accounts in the user table"],
          ["FACULTY", String(userStats.faculty), "faculty accounts"],
          [
            "RECIPES",
            String(recipes.length),
            `${recipes.filter((recipe) => recipe.active).length} active · ${recipes.filter((recipe) => !recipe.active).length} inactive`,
          ],
          ["AUDIT EVENTS", String(counts.events), "recorded activity"],
        ]
      : role === "student"
        ? [
            ["MY SUBMISSIONS", String(counts.mine), "this semester"],
            ["SAVED", String(counts.saved), "bookmarked recipes"],
            ["LIKED", String(counts.liked), "recipes you liked"],
          ]
        : role === "member"
          ? [
              ["SAVED", String(counts.saved), "bookmarked recipes"],
              ["LIKED", String(counts.liked), "recipes you liked"],
              ["PUBLIC RECIPES", String(recipes.filter(isPublic).length), "approved and active"],
            ]
          : [
              ["TOTAL RECIPES", String(recipes.length), "in the archive"],
              ["AWAITING DECISION", String(counts.pending), "approve or reject"],
              [
                "APPROVED",
                String(recipes.filter((recipe) => recipe.status === "Approved").length),
                `${recipes.filter(isPublic).length} public, ${recipes.filter((recipe) => recipe.status === "Approved" && !recipe.active).length} inactive`,
              ],
              [
                "REJECTED",
                String(recipes.filter((recipe) => recipe.status === "Rejected").length),
                "returned to students",
              ],
            ];
  return (
    <>
      <section className="mb-6 rounded-2xl border-2 border-[#f57696] bg-[#fbd2dd] p-5">
        <h2 className="text-xl font-extrabold">Welcome back</h2>
        <p className="mt-1 text-sm">
          {role === "faculty"
            ? `${counts.pending} submissions are still waiting for review or grading.`
            : role === "member"
              ? "Browse the archive, then like, save, or comment on the recipes you follow."
              : role === "admin"
                ? "Two accounts and one category update require your attention."
                : "Track your submissions and the feedback your instructor leaves."}
        </p>
      </section>

      <div className={`grid gap-4 ${stats.length === 3 ? "md:grid-cols-3" : "md:grid-cols-4"}`}>
        {stats.map(([label, value, caption]) => (
          <article key={label} className="rounded-2xl bg-[#fbd2dd] p-5">
            <p className="text-xs font-black">{label}</p>
            <p className="mt-2 text-3xl font-black">{value}</p>
            <p className="mt-3 text-xs">{caption}</p>
          </article>
        ))}
      </div>

      <section className="mt-8">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-black">Recent recipes</h2>
          <button onClick={onViewAll} className="text-sm font-black underline">
            View all
          </button>
        </div>
        <div className="mt-4 overflow-x-auto rounded-xl border border-[#f57696] bg-white">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-[#fbd2dd] text-xs uppercase">
              <tr>
                <th className="p-3">Recipe title</th>
                <th className="p-3">Category</th>
                <th className="p-3">Student</th>
                <th className="p-3">Submitted</th>
                {role !== "member" && (
                  <>
                    <th className="p-3">Status</th>
                    <th className="p-3">Visibility</th>
                  </>
                )}
                <th className="p-3">Action</th>
              </tr>
            </thead>
            <tbody>
              {recent.length === 0 && (
                <tr>
                  <td colSpan={7} className="p-6 text-center text-sm font-bold">
                    No recipes yet.
                  </td>
                </tr>
              )}
              {recent.slice(0, 5).map((recipe) => (
                <tr key={recipe.id} className="border-t border-[#fbd2dd]">
                  <td className="p-3 font-bold">
                    {recipe.title}
                    {recipe.version > 1 && (
                      <span className="block text-[11px] font-normal">
                        Version {recipe.version}
                      </span>
                    )}
                  </td>
                  <td className="p-3">{categoryName(recipe.categoryId)}</td>
                  <td className="p-3">{recipe.student}</td>
                  <td className="p-3 whitespace-nowrap">{recipe.submittedAt}</td>
                  {role !== "member" && (
                    <>
                      <td className="p-3">
                        {recipe.status === "Pending" ? "Pending review" : recipe.status}
                      </td>
                      <td className="p-3">
                        {recipe.active ? "Active" : "Inactive"}
                        {moderator && !isPublic(recipe) && (
                          <span className="block text-[11px]">not public</span>
                        )}
                      </td>
                    </>
                  )}
                  <td className="p-3">
                    <button
                      onClick={() => onOpenRecipe(recipe.id)}
                      className="text-xs font-black underline"
                    >
                      View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
/** recipe_duplication_log, including blocked attempts that never became a recipe. */
function DuplicationLogTable({ onOpenRecipe }) {
  const { duplicationLogs, findRecipe } = useArchive();
  const rows = [...duplicationLogs].sort((a, b) => b.id - a.id);
  return (
    <section>
      <h2 className="text-xl font-black">Duplicate check log</h2>
      <p className="text-sm text-neutral-600">
        Every repository check, including submissions that were blocked. These are not approval
        decisions.
      </p>
      <div
        className={`mt-4 overflow-x-auto rounded-xl border border-[#f57696] bg-white ${
          rows.length > 10 ? "max-h-[32rem] overflow-y-auto" : ""
        }`}
      >
        <table className="min-w-full text-left text-sm">
          <thead className="sticky top-0 z-10 bg-[#fbd2dd] text-xs uppercase">
            <tr>
              <th className="p-3">Submitted title</th>
              <th className="p-3">Student</th>
              <th className="p-3">Result</th>
              <th className="p-3">Closest record</th>
              <th className="p-3">Checked</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((log) => {
              const match = findRecipe(log.matchedRecipeId);
              return (
                <tr key={log.id} className="border-t border-[#fbd2dd]">
                  <td className="p-3 font-bold">
                    {log.recipeId ? (
                      <button
                        onClick={() => onOpenRecipe(log.recipeId)}
                        className="text-left underline"
                      >
                        {log.attemptedTitle}
                      </button>
                    ) : (
                      log.attemptedTitle
                    )}
                    {!log.recipeId && (
                      <span className="block text-[11px] font-normal">not saved</span>
                    )}
                  </td>
                  <td className="p-3">{log.studentName}</td>
                  <td className="p-3 whitespace-nowrap">{log.result}</td>
                  <td className="p-3">{match ? `${match.title} · ${log.similarity}%` : "—"}</td>
                  <td className="p-3 whitespace-nowrap">{log.checkedAt}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
function UserManagement({ onUpdate }) {
  const { fetchUsers, createUser, updateUser } = useArchive();
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState({});
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState(null);
  const [creating, setCreating] = useState(false);
  const [newUser, setNewUser] = useState({ username: "", password: "", fullName: "", email: "", role: "Student", studentNumber: "", yearLevel: "" });
  const [error, setError] = useState("");
  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const rows = await fetchUsers();
      setUsers(rows);
      setRoles(Object.fromEntries(rows.map((user) => [user.id, user.role])));
    } catch (err) {
      setError(err.message || "Unable to load user accounts.");
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, []);
  const createAccount = async (event) => {
    event.preventDefault();
    setCreating(true);
    setError("");
    try {
      await createUser(newUser);
      onUpdate?.(`Created ${newUser.role} account for ${newUser.fullName}.`);
      setNewUser({ username: "", password: "", fullName: "", email: "", role: "Student", studentNumber: "", yearLevel: "" });
      await load();
    } catch (err) {
      setError(err.message || "Unable to create user account.");
    } finally {
      setCreating(false);
    }
  };
  const saveRole = async (user) => {
    setSavingId(user.id);
    setError("");
    try {
      await updateUser(user.id, { role: roles[user.id] });
      onUpdate?.(`Updated ${user.fullName}'s account role.`);
      await load();
    } catch (err) {
      setError(err.message || "Unable to update account role.");
    } finally {
      setSavingId(null);
    }
  };
  return (
    <section className="rounded-2xl border-2 border-[#f57696] bg-white p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-black">User management</h2>
          <p className="mt-1 text-sm text-neutral-600">Accounts loaded from the user table. Administrators can update account roles.</p>
        </div>
        <button onClick={load} className="rounded-lg border-2 border-black px-3 py-2 text-sm font-bold">Refresh</button>
      </div>
      {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm font-bold text-red-700">{error}</p>}
      <form onSubmit={createAccount} className="mt-5 border-y border-[#fbd2dd] py-5">
        <h3 className="mb-4 text-base font-black">Create account</h3>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <label className="grid gap-1 text-sm font-bold">Full name<input required value={newUser.fullName} onChange={(event) => setNewUser((current) => ({ ...current, fullName: event.target.value }))} className="rounded-lg border-2 border-[#f57696] px-3 py-2 font-normal" autoComplete="name" /></label>
          <label className="grid gap-1 text-sm font-bold">Username<input required value={newUser.username} onChange={(event) => setNewUser((current) => ({ ...current, username: event.target.value }))} className="rounded-lg border-2 border-[#f57696] px-3 py-2 font-normal" autoComplete="username" /></label>
          <label className="grid gap-1 text-sm font-bold">Email<input required type="email" value={newUser.email} onChange={(event) => setNewUser((current) => ({ ...current, email: event.target.value }))} className="rounded-lg border-2 border-[#f57696] px-3 py-2 font-normal" autoComplete="email" /></label>
          <label className="grid gap-1 text-sm font-bold">Temporary password<input required type="password" minLength={8} value={newUser.password} onChange={(event) => setNewUser((current) => ({ ...current, password: event.target.value }))} className="rounded-lg border-2 border-[#f57696] px-3 py-2 font-normal" autoComplete="new-password" /></label>
          <label className="grid gap-1 text-sm font-bold">Account type<select value={newUser.role} onChange={(event) => setNewUser((current) => ({ ...current, role: event.target.value }))} className="rounded-lg border-2 border-[#f57696] bg-white px-3 py-2"><option value="Student">Student</option><option value="CommunityMember">Community Member</option><option value="Faculty">Faculty</option></select></label>
          {newUser.role === "Student" && <>
            <label className="grid gap-1 text-sm font-bold">Student number<input required value={newUser.studentNumber} onChange={(event) => setNewUser((current) => ({ ...current, studentNumber: event.target.value }))} className="rounded-lg border-2 border-[#f57696] px-3 py-2 font-normal" /></label>
            <label className="grid gap-1 text-sm font-bold">Year level<input required value={newUser.yearLevel} onChange={(event) => setNewUser((current) => ({ ...current, yearLevel: event.target.value }))} className="rounded-lg border-2 border-[#f57696] px-3 py-2 font-normal" /></label>
          </>}
        </div>
        <button type="submit" disabled={creating} className="mt-4 rounded-lg bg-black px-4 py-2 text-sm font-bold text-white disabled:opacity-50">{creating ? "Creating..." : "Create account"}</button>
      </form>
      <div className="mt-5">
        <h3 className="text-base font-black">Role management</h3>
        <p className="mt-1 text-sm text-neutral-600">Update the account type for an existing user.</p>
      </div>
      {loading ? <p className="mt-5 text-sm font-bold">Loading user accounts...</p> : (
        <div className="mt-5 overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="bg-[#fbd2dd] text-xs uppercase">
              <tr><th className="p-3">Name / username</th><th className="p-3">Email</th><th className="p-3">Registered</th><th className="p-3">Role</th><th className="p-3">Action</th></tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id} className="border-t border-[#fbd2dd]">
                  <td className="p-3"><p className="font-bold">{user.fullName}</p><p className="text-xs text-neutral-500">@{user.username}</p></td>
                  <td className="p-3">{user.email}</td>
                  <td className="p-3 whitespace-nowrap">{user.dateRegistered ? new Date(user.dateRegistered).toLocaleDateString() : "—"}</td>
                  <td className="p-3">
                    <select
                      aria-label={`Role for ${user.fullName}`}
                      value={roles[user.id] || user.role}
                      onChange={(event) => setRoles((current) => ({ ...current, [user.id]: event.target.value }))}
                      className="rounded-lg border-2 border-[#f57696] bg-white p-2 text-xs font-bold"
                    >
                      <option value="Student">Student</option>
                      <option value="Faculty">Faculty</option>
                      <option value="CommunityMember">Community Member</option>
                      <option value="Admin">Administrator</option>
                    </select>
                  </td>
                  <td className="p-3">
                    <button
                      disabled={savingId === user.id || roles[user.id] === user.role}
                      onClick={() => saveRole(user)}
                      className="rounded-lg bg-black px-3 py-2 text-xs font-bold text-white disabled:opacity-40"
                    >{savingId === user.id ? "Saving..." : "Save role"}</button>
                  </td>
                </tr>
              ))}
              {users.length === 0 && <tr><td colSpan={5} className="p-5 text-center">No user accounts found.</td></tr>}
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-4 text-xs text-neutral-500">Account deletion is not provided here because the current database has related records protected by foreign keys and no separate account deactivation field.</p>
    </section>
  );
}
function FacultyStudents() {
  return (
    <section className="rounded-2xl border-2 border-[#f57696] bg-white p-6">
      <h2 className="text-xl font-black">Student account management</h2>
      <p className="mt-2 text-sm text-neutral-600">
        Account listing and role changes are currently available in the administrator workspace.
        Faculty can review student recipe submissions from the Recipe reviews tab.
      </p>
    </section>
  );
}
