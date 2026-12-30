const pool = require("../config/database");
const asyncHandler = require("../utils/asyncHandler");

exports.list = asyncHandler(async (req, res) => {
  const [rows] = await pool.execute(
    `SELECT NotificationID AS id, Title AS title, RecipeTitle AS recipeTitle,
      Message AS message, CreatedAt AS createdAt, ReadAt AS readAt
    FROM notification
    WHERE UserID = ?
    ORDER BY CreatedAt DESC, NotificationID DESC`,
    [req.user.UserID],
  );
  res.json(rows);
});

exports.markRead = asyncHandler(async (req, res) => {
  const [result] = await pool.execute(
    "UPDATE notification SET ReadAt = COALESCE(ReadAt, NOW()) WHERE NotificationID = ? AND UserID = ?",
    [req.params.id, req.user.UserID],
  );
  if (!result.affectedRows) {
    const [rows] = await pool.execute(
      "SELECT NotificationID FROM notification WHERE NotificationID = ? AND UserID = ?",
      [req.params.id, req.user.UserID],
    );
    if (!rows.length) return res.status(404).json({ message: "Notification not found." });
  }
  res.json({ message: "Notification marked as read." });
});

exports.remove = asyncHandler(async (req, res) => {
  const [result] = await pool.execute(
    "DELETE FROM notification WHERE NotificationID = ? AND UserID = ?",
    [req.params.id, req.user.UserID],
  );
  if (!result.affectedRows) {
    return res.status(404).json({ message: "Notification not found." });
  }
  res.json({ message: "Notification deleted." });
});
