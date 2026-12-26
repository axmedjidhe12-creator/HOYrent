const Notification = require("../models/Notification");
const User = require("../models/User");
const express = require("express");
const route = express.Router();
const { notifyUser } = require("../utils/notificationHelpers");
const {
  isPushToken,
  savePushToken,
  removePushToken,
} = require("../utils/pushNotifications");

/** The app gives its phone's push token, so notifications reach it while the app is closed. */
route.post("/push-token", async (req, res) => {
  try {
    const { token, language, runtime } = req.body || {};
    if (!isPushToken(token)) {
      return res.status(400).json({ error: true, message: "Invalid push token" });
    }
    await savePushToken({ userId: req.user.id, token, language, runtime });
    return res.json({ message: "Push notifications on" });
  } catch (err) {
    console.error("POST /api/notifications/push-token failed:", err?.message || err);
    return res
      .status(500)
      .send({ error: true, message: "Something went wrong" });
  }
});

/** The app logs out: its phone stops getting this person's notifications. */
route.delete("/push-token", async (req, res) => {
  try {
    const { token } = req.body || {};
    if (!isPushToken(token)) {
      return res.status(400).json({ error: true, message: "Invalid push token" });
    }
    await removePushToken({ userId: req.user.id, token });
    return res.json({ message: "Push notifications off" });
  } catch (err) {
    console.error("DELETE /api/notifications/push-token failed:", err?.message || err);
    return res
      .status(500)
      .send({ error: true, message: "Something went wrong" });
  }
});

/** Current user's notifications only — role-scoped by to_user. */
route.get("/", async (req, res) => {
  try {
    const notifications = await Notification.findAll({
      where: { to_user: req.user.id },
      order: [
        ["seen", "ASC"],
        ["createdAt", "DESC"],
      ],
      limit: 50,
      include: [
        {
          model: User,
          as: "from",
          attributes: ["id", "first_name", "last_name"],
          required: false,
        },
      ],
    });
    res.json(notifications);
  } catch (err) {
    console.error("GET /api/notifications failed:", err?.message || err);
    return res
      .status(500)
      .send({ error: true, message: err?.message || "Something went wrong" });
  }
});

route.get("/unread-count", async (req, res) => {
  try {
    const count = await Notification.count({
      where: { to_user: req.user.id, seen: false },
    });
    res.json({ count });
  } catch (err) {
    console.error("GET /api/notifications/unread-count failed:", err?.message || err);
    return res
      .status(500)
      .send({ error: true, message: err?.message || "Something went wrong" });
  }
});

route.put("/seen", async (req, res) => {
  try {
    const { id, all } = req.body || {};

    if (all) {
      await Notification.update(
        { seen: true },
        { where: { to_user: req.user.id, seen: false } }
      );
      return res.json({ message: "All notifications marked as read" });
    }

    if (!id) {
      return res.json({ error: true, message: "id is required" });
    }

    const notification = await Notification.findOne({
      where: { id, to_user: req.user.id },
    });
    if (!notification) {
      return res.json({ error: true, message: "Notification not found" });
    }

    notification.seen = true;
    await notification.save();
    return res.json({ message: "Marked as read", notification });
  } catch (err) {
    return res
      .status(500)
      .send({ error: true, message: "Something went wrong" });
  }
});

/** Removes one notification. Only its own reader can, so the id alone is never enough. */
route.delete("/:id", async (req, res) => {
  try {
    const removed = await Notification.destroy({
      where: { id: req.params.id, to_user: req.user.id },
    });
    if (!removed) {
      return res.json({ error: true, message: "Notification not found" });
    }
    return res.json({ message: "Notification removed" });
  } catch (err) {
    console.error("DELETE /api/notifications failed:", err?.message || err);
    return res
      .status(500)
      .send({ error: true, message: "Something went wrong" });
  }
});

/** Optional admin/system broadcast to a specific user. */
route.post("/", async (req, res) => {
  try {
    const { message, to_user, type, link } = req.body || {};
    if (!message || !to_user) {
      return res.json({
        error: true,
        message: "message and to_user are required",
      });
    }

    const perms = req.user?.permissions || [];
    const canBroadcast =
      req?.tenant?.isSuperAdmin ||
      perms.includes("Manage Clients") ||
      perms.includes("View Admin Dashboard");

    if (!canBroadcast && Number(to_user) !== Number(req.user.id)) {
      return res.status(403).json({ error: true, message: "Forbidden" });
    }

    const notification = await notifyUser({
      toUserId: to_user,
      fromUserId: req.user.id,
      type: type || "general",
      message,
      link: link || null,
      io: req.app.locals.io,
    });

    res.status(201).json(notification);
  } catch (err) {
    return res
      .status(500)
      .send({ error: true, message: "Something went wrong" });
  }
});

module.exports = route;
