import React, { createContext, useCallback, useContext, useMemo, useState } from "react";
import { checkDuplicate } from "../lib/duplicates";
import { api, authApi, clearSession, getStoredUser, getToken } from "../lib/api";
const displayNames = {
  student: "Maria Santos",
  faculty: "Jero Rey Sosa",
  admin: "System Administrator",
  member: "Community Member",
};
const ArchiveContext = createContext(null);
let sequence = 0;
const nextId = (prefix) => {
  sequence += 1;
  return `${prefix}-${Date.now()}-${sequence}`;
};
const stamp = () =>
  new Date().toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
const today = () =>
  new Date().toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" });
const nextNumber = (rows) => rows.reduce((max, entry) => Math.max(max, entry.id), 0) + 1;
const normalise = (text) => text.trim().toLowerCase().replace(/\s+/g, " ");
export function ArchiveProvider({ children }) {
  const isBrowserReload = performance.getEntriesByType("navigation")[0]?.type === "reload";
  const [session, setSession] = useState(() => {
    if (!isBrowserReload) return null;
    const user = getStoredUser();
    if (!getToken() || !user) return null;
    const roleMap = { Student: "student", Faculty: "faculty", Admin: "admin", CommunityMember: "member" };
    return { role: roleMap[user.Role] || "student", name: user.FullName, userId: user.UserID, username: user.Username, email: user.Email };
  });
  const [recipes, setRecipes] = useState([]);
  const [events, setEvents] = useState([]);
  const [categories, setCategories] = useState([]);
  const [ingredientCategories, setIngredientCategories] = useState([]);
  const [ingredients, setIngredients] = useState([]);
  const [recipeIngredients, setRecipeIngredients] = useState([]);
  const [recipeSteps, setRecipeSteps] = useState([]);
  const [duplicationLogs, setDuplicationLogs] = useState([]);
  const [activityLogs, setActivityLogs] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [archiveLoading, setArchiveLoading] = useState(true);
  const [archiveError, setArchiveError] = useState("");
  const pushEvent = useCallback((kind, recipeId, detail, actor) => {
    if (!actor) return;
    setEvents((current) => [
      {
        id: nextId("e"),
        kind,
        actor: actor.name,
        actorRole: actor.role,
        recipeId,
        detail,
        at: stamp(),
      },
      ...current,
    ]);
  }, []);
  const updateRecipe = useCallback((recipeId, updater) => {
    setRecipes((current) =>
      current.map((recipe) => (recipe.id === recipeId ? updater(recipe) : recipe)),
    );
  }, []);
  const signIn = useCallback(async (identifier, password, portalRole) => {
    const data = await authApi.login(identifier, password, portalRole);
    const { student } = await authApi.me();
    const roleMap = { Student: "student", Faculty: "faculty", Admin: "admin", CommunityMember: "member" };
    const user = data.user;
    const nextSession = {
      role: roleMap[user.Role] || "student",
      name: user.FullName,
      userId: user.UserID,
      username: user.Username,
      email: user.Email,
      student,
    };
    setSession(nextSession);
    return nextSession;
  }, []);
  const signUp = useCallback(async (payload) => authApi.register(payload), []);
  const signOut = useCallback(async () => {
    await authApi.logout();
    setSession(null);
  }, []);
  React.useEffect(() => {
    if (!isBrowserReload) {
      clearSession();
      return;
    }
    if (!getToken()) return;
    let active = true;
    authApi.me().then(({ user, student }) => {
      if (!active) return;
      const roleMap = { Student: "student", Faculty: "faculty", Admin: "admin", CommunityMember: "member" };
      setSession({
        role: roleMap[user.Role] || "student",
        name: user.FullName,
        userId: user.UserID,
        username: user.Username,
        email: user.Email,
        student,
      });
    }).catch(() => {
      clearSession();
      if (active) setSession(null);
    });
    return () => { active = false; };
  }, [isBrowserReload]);
  const mapRecipe = useCallback((row) => ({
    ...row,
    id: Number(row.id),
    submittedBy: Number(row.submittedBy),
    categoryId: Number(row.categoryId),
    assignedFacultyId: row.assignedFacultyId == null ? null : Number(row.assignedFacultyId),
    prepTime: Number(row.prepTime || 0),
    cookTime: Number(row.cookTime || 0),
    totalDuration: Number(row.totalDuration || 0),
    subjectOnly: Boolean(row.subjectOnly),
    detailsLoaded: Array.isArray(row.ingredients) && Array.isArray(row.steps),
    pdfName: row.pdfFile ? String(row.pdfFile).split("/").pop() : "",
    submittedAt: row.submittedAt ? new Date(row.submittedAt).toLocaleDateString() : "",
    active: Boolean(row.active),
    student: row.student || "Unknown contributor",
    likedBy: [],
    savedBy: [],
    comments: [],
    grade: null,
    origin: row.isCopy ? "Adapted" : "Original",
    originNote: row.reviewRemarks || "No additional source note is stored in the database.",
    version: row.isCopy ? 2 : 1,
    ingredients: (row.ingredients || []).map((item) => ({
      ...item, id: Number(item.id), quantity: Number(item.quantity || 0),
    })),
    steps: (row.steps || []).map((item) => ({
      ...item, id: Number(item.id), stepNumber: Number(item.stepNumber),
    })),
  }), []);
  const refreshArchive = useCallback(async () => {
    setArchiveLoading(true);
    setArchiveError("");
    const results = await Promise.allSettled([
      api("/recipes"),
      api("/categories"),
      api("/ingredients"),
      api("/ingredients/categories/list"),
    ]);
    const [recipeResult, categoryResult, ingredientResult, ingredientCategoryResult] = results;
    const errors = [];
    if (recipeResult.status === "fulfilled") {
      setRecipes(recipeResult.value.map(mapRecipe));
    } else {
      setRecipes([]);
      errors.push(`Recipes: ${recipeResult.reason?.message || "Unable to load recipes."}`);
    }
    if (categoryResult.status === "fulfilled") {
      setCategories(categoryResult.value.map((row) => ({ ...row, id: Number(row.id), active: true })));
    } else {
      setCategories([]);
      errors.push(`Categories: ${categoryResult.reason?.message || "Unable to load categories."}`);
    }
    if (ingredientResult.status === "fulfilled") {
      setIngredients(ingredientResult.value.map((row) => ({
        ...row, id: Number(row.id),
        ingredientCategoryId: row.categoryId == null ? 1 : Number(row.categoryId),
      })));
    } else {
      setIngredients([]);
      errors.push(`Ingredients: ${ingredientResult.reason?.message || "Unable to load ingredients."}`);
    }
    if (ingredientCategoryResult.status === "fulfilled") {
      setIngredientCategories(ingredientCategoryResult.value.map((row) => ({ ...row, id: Number(row.id) })));
    } else {
      setIngredientCategories([]);
      errors.push(
        `Ingredient categories: ${ingredientCategoryResult.reason?.message || "Unable to load ingredient categories."}`,
      );
    }
    setArchiveError(errors.join(" "));
    setArchiveLoading(false);
  }, [mapRecipe]);
  const fetchRecipe = useCallback(async (recipeId) => {
    const row = await api(`/recipes/${recipeId}`);
    const mappedDetail = mapRecipe(row);
    const existing = recipes.find((recipe) => recipe.id === mappedDetail.id);
    const detail = {
      ...mappedDetail,
      savedBy: existing?.savedBy ?? mappedDetail.savedBy,
    };
    setRecipes((current) => {
      const exists = current.some((recipe) => recipe.id === detail.id);
      return exists
        ? current.map((recipe) => recipe.id === detail.id ? detail : recipe)
        : [detail, ...current];
    });
    return detail;
  }, [mapRecipe, recipes]);
  React.useEffect(() => {
    refreshArchive();
  }, [refreshArchive, session?.userId]);
  /* ---------- relationship selectors ---------- */
  const categoryName = useCallback(
    (categoryId) =>
      categories.find((category) => category.id === categoryId)?.name ?? "Uncategorised",
    [categories],
  );
  const getRecipeIngredients = useCallback(
    (recipeId) =>
      recipeIngredients
        .filter((line) => line.recipeId === recipeId)
        .map((line) => {
          const ingredient = ingredients.find((entry) => entry.id === line.ingredientId);
          const category = ingredientCategories.find(
            (entry) => entry.id === ingredient?.ingredientCategoryId,
          );
          return {
            ...line,
            name: ingredient?.name ?? "Unknown ingredient",
            categoryName: category?.name ?? "—",
          };
        }),
    [ingredientCategories, ingredients, recipeIngredients],
  );
  const getRecipeSteps = useCallback(
    (recipeId) =>
      recipeSteps
        .filter((step) => step.recipeId === recipeId)
        .sort((a, b) => a.stepNumber - b.stepNumber),
    [recipeSteps],
  );
  const getDuplicationLog = useCallback(
    (recipeId) =>
      duplicationLogs.filter((log) => log.recipeId === recipeId).sort((a, b) => b.id - a.id)[0] ??
      null,
    [duplicationLogs],
  );
  const ingredientNamesFor = useCallback(
    (recipeId) => getRecipeIngredients(recipeId).map((line) => line.name),
    [getRecipeIngredients],
  );
  /* ---------- visibility ---------- */
  const isPublic = useCallback(
    (recipe) => recipe.status === "Approved" && recipe.active && recipe.visibility === "Public",
    [],
  );
  const moderate = session?.role === "faculty" || session?.role === "admin";
  const canSeeReview = useCallback(
    (recipe) => {
      if (!session) return false;
      const isOwner = Number(recipe.submittedBy) === Number(session.userId);
      const isAssignedFaculty =
        session.role === "faculty" &&
        Number(recipe.assignedFacultyId) === Number(session.userId);
      if (isOwner || isAssignedFaculty) return true;
      if (recipe.status === "Pending" && recipe.visibility === "Private" && !recipe.subjectOnly) {
        return moderate;
      }
      return recipe.visibility !== "Private" && moderate;
    },
    [moderate, session],
  );
  const canView = useCallback(
    (recipe) => isPublic(recipe) || canSeeReview(recipe),
    [canSeeReview, isPublic],
  );
  /* ---------- engagement ---------- */
  const toggleLike = useCallback(
    (recipeId) => {
      if (!session) return;
      const name = session.name;
      let liked = false;
      updateRecipe(recipeId, (recipe) => {
        liked = !recipe.likedBy.includes(name);
        return {
          ...recipe,
          likedBy: liked
            ? [...recipe.likedBy, name]
            : recipe.likedBy.filter((entry) => entry !== name),
        };
      });
      const recipe = recipes.find((entry) => entry.id === recipeId);
      if (liked && recipe) pushEvent("like", recipeId, `liked ${recipe.title}`, session);
    },
    [pushEvent, recipes, session, updateRecipe],
  );
  const toggleSave = useCallback(
    (recipeId) => {
      if (!session) return;
      const name = session.name;
      updateRecipe(recipeId, (recipe) => ({
        ...recipe,
        savedBy: recipe.savedBy.includes(name)
          ? recipe.savedBy.filter((entry) => entry !== name)
          : [...recipe.savedBy, name],
      }));
    },
    [session, updateRecipe],
  );
  const addComment = useCallback(
    (recipeId, text) => {
      if (!session || !text.trim()) return;
      updateRecipe(recipeId, (recipe) => ({
        ...recipe,
        comments: [
          ...recipe.comments,
          {
            id: nextId("c"),
            author: session.name,
            role: session.role,
            text: text.trim(),
            at: stamp(),
          },
        ],
      }));
      const recipe = recipes.find((entry) => entry.id === recipeId);
      if (recipe) pushEvent("comment", recipeId, `commented on ${recipe.title}`, session);
    },
    [pushEvent, recipes, session, updateRecipe],
  );
  /* ---------- review (faculty) ---------- */
  const gradeRecipe = useCallback(
    (recipeId, score, remark) => {
      // The current MySQL schema has no grade columns/table; do not claim this is persisted.
      return Promise.reject(new Error("Faculty grading is not yet supported by the current database schema."));
    },
    [],
  );
  const decide = useCallback(async (recipeId, approved, note) => {
    if (!session || !["faculty", "admin"].includes(session.role)) {
      throw new Error("Only faculty and administrators can review recipes.");
    }
    await api(`/recipes/${recipeId}/review`, {
      method: "PATCH",
      body: { status: approved ? "Approved" : "Rejected", remarks: note || "" },
    });
    await refreshArchive();
  }, [refreshArchive, session]);
  const approveRecipe = useCallback((recipeId, note) => decide(recipeId, true, note), [decide]);
  const rejectRecipe = useCallback((recipeId, note) => decide(recipeId, false, note), [decide]);
  const setActive = useCallback(async (recipeId, active) => {
    if (!session || !["faculty", "admin"].includes(session.role)) {
      throw new Error("Only faculty and administrators can change recipe visibility.");
    }
    await api(`/recipes/${recipeId}/active`, {
      method: "PATCH",
      body: { active },
    });
    await refreshArchive();
  }, [refreshArchive, session]);
  const setRecipeVisibility = useCallback(async (recipeId, visibility) => {
    await api(`/recipes/${recipeId}/visibility`, {
      method: "PATCH",
      body: { visibility },
    });
    updateRecipe(recipeId, (recipe) => ({
      ...recipe,
      visibility,
    }));
  }, [updateRecipe]);
  const deleteRecipe = useCallback(async (recipeId, reason) => {
    if (!session || !["faculty", "admin"].includes(session.role)) {
      throw new Error("Only faculty and administrators can purge recipes.");
    }
    await api(`/recipes/${recipeId}`, { method: "DELETE", body: { reason } });
    await refreshArchive();
  }, [refreshArchive, session]);
  const fetchNotifications = useCallback(async () => {
    const rows = await api("/notifications");
    setNotifications(rows);
    return rows;
  }, []);
  const markNotificationRead = useCallback(async (notificationId) => {
    await api(`/notifications/${notificationId}/read`, { method: "PATCH" });
    setNotifications((current) =>
      current.map((notification) =>
        notification.id === notificationId
          ? { ...notification, readAt: new Date().toISOString() }
          : notification,
      ),
    );
  }, []);
  const deleteNotification = useCallback(async (notificationId) => {
    await api(`/notifications/${notificationId}`, { method: "DELETE" });
    setNotifications((current) =>
      current.filter((notification) => notification.id !== notificationId),
    );
  }, []);
  const fetchUsers = useCallback(async () => api("/users"), []);
  const createUser = useCallback(async (payload) => api("/users", { method: "POST", body: payload }), []);
  const fetchActivityLogs = useCallback(async () => {
    const rows = await api("/activity-logs");
    setActivityLogs(rows);
    return rows;
  }, []);
  const manageRecord = useCallback(async (resource, id, method, payload) => {
    const path = resource === "ingredient-categories" ? `/ingredients/categories/${id || ""}` : `/${resource}/${id || ""}`;
    const result = await api(path.replace(/\/$/, ""), { method, body: payload });
    await refreshArchive();
    return result;
  }, [refreshArchive]);
  const updateUser = useCallback(async (userId, changes) => {
    const result = await api(`/users/${userId}`, { method: "PUT", body: changes });
    return result;
  }, []);
  /* ---------- submission (students) ---------- */
  const previewDuplicateCheck = useCallback(
    (draft) =>
      session
        ? checkDuplicate({ ...draft, studentName: session.name }, recipes, ingredientNamesFor)
        : null,
    [ingredientNamesFor, recipes, session],
  );
  const addRecipe = useCallback(async (input) => {
    if (!session || session.role !== "student") {
      return { ok: false, message: "Only student accounts can submit culinary outputs." };
    }
    const check = checkDuplicate({
      title: input.title,
      categoryId: input.categoryId,
      ingredientNames: input.ingredients.map((line) => line.name),
      studentName: session.name,
      originalRecipeId: input.originalRecipeId,
    }, recipes, ingredientNamesFor);
    if (!check) return { ok: false, message: "Add a recipe title before submitting." };
    if (!check.allowed) return { ok: false, message: check.message };
    const form = new FormData();
    form.append("title", input.title.trim());
    form.append("description", input.description.trim());
    form.append("categoryId", String(input.categoryId));
    form.append("prepTime", String(input.prepTime || 0));
    form.append("cookTime", String(input.cookTime || 0));
    form.append("submissionType", input.submissionType || "Public");
    if (input.submissionType === "Subject") {
      form.append("facultyName", input.facultyName.trim());
      form.append("classId", input.classId.trim());
    }
    form.append("ingredients", JSON.stringify(input.ingredients.map((line) => ({
      name: line.name.trim(),
      categoryId: Number(line.ingredientCategoryId) || null,
      quantity: Number(line.quantity),
      unit: line.unit,
      originLocality:
        line.ingredientType === "Regional Speciality" ? line.originLocality.trim() : null,
      ingredientType: line.ingredientType,
    }))));
    form.append("steps", JSON.stringify(input.steps.map((step) => ({
      instruction: step.instruction.trim(),
    }))));
    if (input.originalRecipeId) form.append("originalRecipeId", String(input.originalRecipeId));
    form.append("dishPhoto", input.dishPhoto);
    form.append("pdfFile", input.pdfFile);
    try {
      const response = await api("/recipes", { method: "POST", body: form });
      const created = mapRecipe(response.recipe);
      setRecipes((current) => [created, ...current.filter((recipe) => recipe.id !== created.id)]);
      return { ok: true, recipe: created, check };
    } catch (error) {
      return { ok: false, message: error.message || "Recipe submission failed." };
    }
  }, [ingredientNamesFor, mapRecipe, recipes, session]);
  const value = useMemo(
    () => ({
      session,
      recipes,
      events,
      categories,
      archiveLoading,
      archiveError,
      refreshArchive,
      fetchRecipe,
      ingredientCategories,
      ingredients,
      duplicationLogs,
      can: {
        post: session?.role === "student",
        engage: Boolean(session),
        grade: session?.role === "faculty",
        moderate,
      },
      signIn,
      signUp,
      signOut,
      fetchUsers,
      createUser,
      updateUser,
      fetchActivityLogs,
      activityLogs,
      notifications,
      fetchNotifications,
      markNotificationRead,
      deleteNotification,
      manageRecord,
      toggleLike,
      toggleSave,
      addComment,
      gradeRecipe,
      approveRecipe,
      rejectRecipe,
      setActive,
      setRecipeVisibility,
      deleteRecipe,
      addRecipe,
      previewDuplicateCheck,
      isLiked: (recipe) => Boolean(session && recipe.likedBy.includes(session.name)),
      isSaved: (recipe) => Boolean(session && recipe.savedBy.includes(session.name)),
      isPublic,
      canView,
      canSeeReview,
      categoryName,
      getRecipeIngredients,
      getRecipeSteps,
      getDuplicationLog,
      findRecipe: (recipeId) =>
        recipeId ? (recipes.find((recipe) => recipe.id === recipeId) ?? null) : null,
    }),
    [
      addComment,
      addRecipe,
      archiveError,
      archiveLoading,
      refreshArchive,
      fetchRecipe,
      fetchUsers,
      createUser,
      updateUser,
      fetchActivityLogs,
      activityLogs,
      notifications,
      fetchNotifications,
      markNotificationRead,
      deleteNotification,
      manageRecord,
      approveRecipe,
      canSeeReview,
      canView,
      categories,
      categoryName,
      duplicationLogs,
      events,
      getDuplicationLog,
      getRecipeIngredients,
      getRecipeSteps,
      gradeRecipe,
      ingredientCategories,
      ingredients,
      isPublic,
      moderate,
      previewDuplicateCheck,
      recipes,
      rejectRecipe,
      session,
      setActive,
      setRecipeVisibility,
      deleteRecipe,
      signIn,
      signUp,
      signOut,
      fetchUsers,
      updateUser,
      toggleLike,
      toggleSave,
    ],
  );
  return <ArchiveContext.Provider value={value}>{children}</ArchiveContext.Provider>;
}
export function useArchive() {
  const context = useContext(ArchiveContext);
  if (!context) throw new Error("useArchive must be used inside ArchiveProvider");
  return context;
}
