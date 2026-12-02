var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// server.ts
var import_config = require("dotenv/config");
var import_node_crypto2 = __toESM(require("node:crypto"), 1);
var import_express = __toESM(require("express"), 1);
var import_node_fs2 = __toESM(require("node:fs"), 1);
var import_node_http = __toESM(require("node:http"), 1);
var import_node_path2 = __toESM(require("node:path"), 1);
var import_node_url2 = require("node:url");
var import_ws = require("ws");

// server/db.ts
var import_node_crypto = __toESM(require("node:crypto"), 1);
var import_node_fs = __toESM(require("node:fs"), 1);
var import_node_path = __toESM(require("node:path"), 1);
var import_node_url = require("node:url");
var import_promise = __toESM(require("mysql2/promise"), 1);

// src/shared/seedData.ts
function createSeedSnapshot(now = Date.now()) {
  const hour = 36e5;
  const day = 864e5;
  return {
    users: [
      {
        id: "u_alexey",
        name: "\u0410\u043B\u0435\u043A\u0441\u0435\u0439 \u041C\u043E\u0440\u043E\u0437\u043E\u0432",
        username: "@alexey_morozov",
        phone: "+7 (999) 412-80-15",
        bio: "\u041F\u0440\u043E\u0434\u0443\u043A\u0442\u043E\u0432\u044B\u0439 \u0434\u0438\u0437\u0430\u0439\u043D\u0435\u0440. \u041F\u0440\u043E\u0435\u043A\u0442\u0438\u0440\u0443\u044E \u0431\u044B\u0441\u0442\u0440\u044B\u0435 \u0438\u043D\u0442\u0435\u0440\u0444\u0435\u0439\u0441\u044B \u0438 \u0434\u0438\u0437\u0430\u0439\u043D-\u0441\u0438\u0441\u0442\u0435\u043C\u044B.",
        avatarUrl: "/src/assets/images/avatar_alexey_1796247798918.jpg",
        accentColor: "#2AABEE",
        lastSeen: now
      },
      {
        id: "u_maria",
        name: "\u041C\u0430\u0440\u0438\u044F \u0421\u043E\u043A\u043E\u043B\u043E\u0432\u0430",
        username: "@maria_arch",
        phone: "+7 (916) 704-22-91",
        bio: "\u0410\u0440\u0445\u0438\u0442\u0435\u043A\u0442\u043E\u0440 \u0436\u0438\u043B\u044B\u0445 \u0438 \u043E\u0431\u0449\u0435\u0441\u0442\u0432\u0435\u043D\u043D\u044B\u0445 \u043F\u0440\u043E\u0441\u0442\u0440\u0430\u043D\u0441\u0442\u0432 \xB7 \u0431\u044E\u0440\u043E Nordform.",
        avatarUrl: "/src/assets/images/avatar_maria_1796247801182.jpg",
        accentColor: "#0EA5E9",
        lastSeen: now - 12e4
      },
      {
        id: "u_dmitry",
        name: "\u0414\u043C\u0438\u0442\u0440\u0438\u0439 \u0412\u043E\u043B\u043A\u043E\u0432",
        username: "@dmitry_dev",
        phone: "+7 (926) 519-03-44",
        bio: "Full-stack \u0440\u0430\u0437\u0440\u0430\u0431\u043E\u0442\u0447\u0438\u043A \xB7 TypeScript, WebSockets, \u0440\u0430\u0441\u043F\u0440\u0435\u0434\u0435\u043B\u0451\u043D\u043D\u044B\u0435 \u0441\u0438\u0441\u0442\u0435\u043C\u044B.",
        avatarUrl: "/src/assets/images/avatar_dmitry_1796247799737.jpg",
        accentColor: "#6366F1",
        lastSeen: now - 9e5
      },
      {
        id: "u_elena",
        name: "\u0415\u043B\u0435\u043D\u0430 \u041A\u0440\u044B\u043B\u043E\u0432\u0430",
        username: "@elena_pm",
        phone: "+7 (903) 881-17-60",
        bio: "\u0420\u0443\u043A\u043E\u0432\u043E\u0434\u0438\u0442\u0435\u043B\u044C \u043F\u0440\u043E\u0434\u0443\u043A\u0442\u0430. \u0421\u043E\u0431\u0438\u0440\u0430\u044E \u0440\u0435\u043B\u0438\u0437\u044B \u0431\u0435\u0437 \u043B\u0438\u0448\u043D\u0438\u0445 \u0441\u043E\u0437\u0432\u043E\u043D\u043E\u0432.",
        accentColor: "#10B981",
        lastSeen: now - 36e5
      }
    ],
    chats: [
      {
        id: "chat_saved",
        type: "saved",
        title: "\u0418\u0437\u0431\u0440\u0430\u043D\u043D\u043E\u0435",
        description: "\u041B\u0438\u0447\u043D\u043E\u0435 \u043E\u0431\u043B\u0430\u0447\u043D\u043E\u0435 \u0445\u0440\u0430\u043D\u0438\u043B\u0438\u0449\u0435 \u0437\u0430\u043C\u0435\u0442\u043E\u043A, \u0441\u0441\u044B\u043B\u043E\u043A \u0438 \u0432\u0430\u0436\u043D\u044B\u0445 \u0444\u0430\u0439\u043B\u043E\u0432.",
        accentColor: "#2AABEE",
        memberIds: ["u_alexey"],
        pinnedBy: ["u_alexey"],
        mutedBy: [],
        unreadBy: {}
      },
      {
        id: "chat_maria",
        type: "direct",
        title: "\u041C\u0430\u0440\u0438\u044F \u0421\u043E\u043A\u043E\u043B\u043E\u0432\u0430",
        description: "",
        accentColor: "#0EA5E9",
        memberIds: ["u_alexey", "u_maria"],
        pinnedBy: ["u_alexey"],
        mutedBy: [],
        pinnedMessageId: "msg_m3",
        unreadBy: {}
      },
      {
        id: "chat_product",
        type: "group",
        title: "\u041A\u043E\u043C\u0430\u043D\u0434\u0430 \u041F\u0440\u043E\u0434\u0443\u043A\u0442\u0430",
        username: "@product_core",
        description: "\u041E\u0431\u0441\u0443\u0436\u0434\u0435\u043D\u0438\u0435 \u0441\u043F\u0440\u0438\u043D\u0442\u043E\u0432, \u043F\u0440\u043E\u0442\u043E\u0442\u0438\u043F\u043E\u0432 \u0438 \u0440\u0435\u043B\u0438\u0437\u043D\u044B\u0445 \u0441\u0431\u043E\u0440\u043E\u043A \u0432\u0435\u0431-\u043F\u043B\u0430\u0442\u0444\u043E\u0440\u043C\u044B.",
        accentColor: "#6366F1",
        memberIds: ["u_alexey", "u_maria", "u_dmitry", "u_elena"],
        pinnedBy: [],
        mutedBy: [],
        pinnedMessageId: "msg_p2",
        unreadBy: {}
      },
      {
        id: "chat_arch",
        type: "channel",
        title: "\u0410\u0440\u0445\u0438\u0442\u0435\u043A\u0442\u0443\u0440\u0430 \u0438 \u0414\u0438\u0437\u0430\u0439\u043D",
        username: "@nordic_arch",
        description: "\u0415\u0436\u0435\u0434\u043D\u0435\u0432\u043D\u0430\u044F \u043F\u043E\u0434\u0431\u043E\u0440\u043A\u0430 \u0441\u043A\u0430\u043D\u0434\u0438\u043D\u0430\u0432\u0441\u043A\u043E\u0439 \u0430\u0440\u0445\u0438\u0442\u0435\u043A\u0442\u0443\u0440\u044B, \u0438\u043D\u0442\u0435\u0440\u044C\u0435\u0440\u043E\u0432 \u0438 \u043C\u0438\u043D\u0438\u043C\u0430\u043B\u0438\u0441\u0442\u0438\u0447\u043D\u044B\u0445 \u0440\u0435\u0448\u0435\u043D\u0438\u0439.",
        avatarUrl: "/src/assets/images/avatar_channel_arch_1796247800240.jpg",
        accentColor: "#0284C7",
        verified: true,
        memberIds: ["u_alexey", "u_maria", "u_dmitry", "u_elena"],
        subscriberCount: 2480,
        pinnedBy: [],
        mutedBy: [],
        unreadBy: { u_alexey: 1 }
      },
      {
        id: "chat_dmitry",
        type: "direct",
        title: "\u0414\u043C\u0438\u0442\u0440\u0438\u0439 \u0412\u043E\u043B\u043A\u043E\u0432",
        description: "",
        accentColor: "#6366F1",
        memberIds: ["u_alexey", "u_dmitry"],
        pinnedBy: [],
        mutedBy: [],
        unreadBy: { u_alexey: 2 }
      },
      {
        id: "chat_elena",
        type: "direct",
        title: "\u0415\u043B\u0435\u043D\u0430 \u041A\u0440\u044B\u043B\u043E\u0432\u0430",
        description: "",
        accentColor: "#10B981",
        memberIds: ["u_alexey", "u_elena"],
        pinnedBy: [],
        mutedBy: ["u_alexey"],
        unreadBy: {}
      }
    ],
    messages: {
      chat_saved: [
        {
          id: "msg_s1",
          chatId: "chat_saved",
          senderId: "u_alexey",
          text: "\u0427\u0435\u043A\u043B\u0438\u0441\u0442 \u043F\u0435\u0440\u0435\u0434 \u043F\u0440\u0435\u0437\u0435\u043D\u0442\u0430\u0446\u0438\u0435\u0439:\n1. \u041F\u0440\u043E\u0432\u0435\u0440\u0438\u0442\u044C \u0430\u0434\u0430\u043F\u0442\u0438\u0432\u043D\u043E\u0441\u0442\u044C \u0441\u0435\u0442\u043A\u0438 \u043D\u0430 390px\n2. \u0421\u0432\u0435\u0440\u0438\u0442\u044C \u043A\u043E\u043D\u0442\u0440\u0430\u0441\u0442 \u0442\u0451\u043C\u043D\u043E\u0439 \u0442\u0435\u043C\u044B\n3. \u041F\u043E\u0434\u0433\u043E\u0442\u043E\u0432\u0438\u0442\u044C \u0441\u0441\u044B\u043B\u043A\u0438 \u043D\u0430 \u043C\u0430\u043A\u0435\u0442\u044B",
          createdAt: now - day - 2 * hour,
          reactions: [],
          readBy: ["u_alexey"]
        },
        {
          id: "msg_s2",
          chatId: "chat_saved",
          senderId: "u_alexey",
          text: "\u0420\u0435\u0444\u0435\u0440\u0435\u043D\u0441 \u0441\u0435\u0432\u0435\u0440\u043D\u043E\u0433\u043E \u043F\u0430\u0432\u0438\u043B\u044C\u043E\u043D\u0430 \u2014 \u043E\u0442\u043B\u0438\u0447\u043D\u044B\u0439 \u0431\u0430\u043B\u0430\u043D\u0441 \u0434\u0435\u0440\u0435\u0432\u0430 \u0438 \u043F\u0430\u043D\u043E\u0440\u0430\u043C\u043D\u043E\u0433\u043E \u0441\u0442\u0435\u043A\u043B\u0430.",
          createdAt: now - 4 * hour,
          attachments: [
            {
              id: "att_saved_1",
              kind: "image",
              name: "nordic-pavilion.jpg",
              url: "/src/assets/images/media_nordic_pavilion_1796247800968.jpg",
              size: 482300,
              mimeType: "image/jpeg"
            }
          ],
          reactions: [],
          readBy: ["u_alexey"]
        }
      ],
      chat_maria: [
        {
          id: "msg_m1",
          chatId: "chat_maria",
          senderId: "u_maria",
          text: "\u0410\u043B\u0435\u043A\u0441\u0435\u0439, \u0434\u043E\u0431\u0440\u043E\u0435 \u0443\u0442\u0440\u043E! \u041E\u0442\u043F\u0440\u0430\u0432\u0438\u043B\u0430 \u0444\u0438\u043D\u0430\u043B\u044C\u043D\u044B\u0435 \u0432\u0438\u0437\u0443\u0430\u043B\u0438\u0437\u0430\u0446\u0438\u0438 \u043F\u0430\u0432\u0438\u043B\u044C\u043E\u043D\u0430 \u0432 \u041A\u0430\u0440\u0435\u043B\u0438\u0438.",
          createdAt: now - day - 3 * hour,
          reactions: [{ emoji: "\u{1F44D}", userIds: ["u_alexey"] }],
          readBy: ["u_alexey", "u_maria"]
        },
        {
          id: "msg_m2",
          chatId: "chat_maria",
          senderId: "u_alexey",
          text: "\u041F\u043E\u043B\u0443\u0447\u0438\u043B, \u0441\u0435\u0439\u0447\u0430\u0441 \u043F\u043E\u0441\u043C\u043E\u0442\u0440\u044E \u043D\u0430 \u0431\u043E\u043B\u044C\u0448\u043E\u043C \u044D\u043A\u0440\u0430\u043D\u0435. \u041A\u0430\u043A \u0432\u0430\u043C \u0441\u0432\u0435\u0442 \u043D\u0430 \u0440\u0430\u0441\u0441\u0432\u0435\u0442\u0435 \u043F\u043E\u043B\u0443\u0447\u0438\u043B\u0441\u044F?",
          createdAt: now - day - 2.5 * hour,
          replyToId: "msg_m1",
          reactions: [],
          readBy: ["u_alexey", "u_maria"]
        },
        {
          id: "msg_m3",
          chatId: "chat_maria",
          senderId: "u_maria",
          text: "\u0421\u043E\u0431\u0440\u0430\u043B\u0438 \u0443\u0442\u0440\u0435\u043D\u043D\u0438\u0439 \u0440\u0435\u043D\u0434\u0435\u0440 \u0441 \u043C\u044F\u0433\u043A\u0438\u043C \u0442\u0443\u043C\u0430\u043D\u043E\u043C \u2014 \u0437\u0430\u043A\u0430\u0437\u0447\u0438\u043A\u0443 \u043E\u0447\u0435\u043D\u044C \u043F\u043E\u043D\u0440\u0430\u0432\u0438\u043B\u0430\u0441\u044C \u0442\u0435\u0440\u0440\u0430\u0441\u0430.",
          createdAt: now - 3 * hour,
          attachments: [
            {
              id: "att_maria_1",
              kind: "image",
              name: "karelia-pavilion-dawn.jpg",
              url: "/src/assets/images/media_nordic_pavilion_1796247800968.jpg",
              size: 514200,
              mimeType: "image/jpeg"
            }
          ],
          reactions: [
            { emoji: "\u{1F525}", userIds: ["u_alexey"] },
            { emoji: "\u2764\uFE0F", userIds: ["u_maria"] }
          ],
          readBy: ["u_alexey", "u_maria"]
        },
        {
          id: "msg_m4",
          chatId: "chat_maria",
          senderId: "u_maria",
          text: "\u0415\u0441\u043B\u0438 \u0431\u0443\u0434\u0435\u0442 \u0443\u0434\u043E\u0431\u043D\u043E, \u0441\u043E\u0437\u0432\u043E\u043D\u0438\u043C\u0441\u044F \u0432 16:00 \u043E\u0431\u0441\u0443\u0434\u0438\u0442\u044C \u0438\u043D\u0442\u0435\u0440\u0430\u043A\u0442\u0438\u0432\u043D\u0443\u044E \u043A\u0430\u0440\u0442\u0443 \u043E\u0431\u044A\u0435\u043A\u0442\u0430.",
          createdAt: now - 42 * 6e4,
          reactions: [],
          readBy: ["u_alexey", "u_maria"]
        }
      ],
      chat_product: [
        {
          id: "msg_p1",
          chatId: "chat_product",
          senderId: "u_elena",
          text: "\u041A\u043E\u043B\u043B\u0435\u0433\u0438, \u043E\u0431\u043D\u043E\u0432\u0438\u043B\u0438 \u0434\u043E\u0440\u043E\u0436\u043D\u0443\u044E \u043A\u0430\u0440\u0442\u0443 \u043D\u0430 \u0434\u0435\u043A\u0430\u0431\u0440\u044C. \u0412\u0441\u0435 \u043E\u0441\u043D\u043E\u0432\u043D\u044B\u0435 \u0437\u0430\u0434\u0430\u0447\u0438 \u043F\u043E WebSocket-\u0441\u0438\u043D\u0445\u0440\u043E\u043D\u0438\u0437\u0430\u0446\u0438\u0438 \u0443\u0436\u0435 \u0432 \u0442\u0435\u0441\u0442\u0435.",
          createdAt: now - day - hour,
          reactions: [{ emoji: "\u{1F44F}", userIds: ["u_alexey", "u_dmitry"] }],
          readBy: ["u_alexey", "u_maria", "u_dmitry", "u_elena"]
        },
        {
          id: "msg_p2",
          chatId: "chat_product",
          senderId: "u_dmitry",
          text: "\u0421\u043F\u0435\u0446\u0438\u0444\u0438\u043A\u0430\u0446\u0438\u044F \u043F\u0440\u043E\u0442\u043E\u043A\u043E\u043B\u0430 \u0440\u0435\u0430\u043B\u044C\u043D\u043E\u0433\u043E \u0432\u0440\u0435\u043C\u0435\u043D\u0438 \u0438 \u0441\u0442\u0440\u0443\u043A\u0442\u0443\u0440\u0430 \u0441\u043E\u0431\u044B\u0442\u0438\u0439 \u0432 \u043F\u0440\u0438\u043A\u0440\u0435\u043F\u043B\u0451\u043D\u043D\u043E\u043C \u0434\u043E\u043A\u0443\u043C\u0435\u043D\u0442\u0435.",
          createdAt: now - 5 * hour,
          attachments: [
            {
              id: "att_doc_1",
              kind: "file",
              name: "Realtime_Protocol_v2.pdf",
              url: "#",
              size: 1284e3,
              mimeType: "application/pdf"
            }
          ],
          reactions: [{ emoji: "\u{1F44D}", userIds: ["u_elena"] }],
          readBy: ["u_alexey", "u_maria", "u_dmitry", "u_elena"]
        },
        {
          id: "msg_p3",
          chatId: "chat_product",
          senderId: "u_elena",
          text: "\u0414\u0430\u0432\u0430\u0439\u0442\u0435 \u0432\u044B\u0431\u0435\u0440\u0435\u043C \u0443\u0434\u043E\u0431\u043D\u043E\u0435 \u0432\u0440\u0435\u043C\u044F \u0434\u043B\u044F \u043E\u0431\u0449\u0435\u0433\u043E \u0434\u0435\u043C\u043E \u043D\u043E\u0432\u043E\u0439 \u0432\u0435\u0440\u0441\u0438\u0438 \u043C\u0435\u0441\u0441\u0435\u043D\u0434\u0436\u0435\u0440\u0430:",
          createdAt: now - 95 * 6e4,
          poll: {
            question: "\u0412\u043E \u0441\u043A\u043E\u043B\u044C\u043A\u043E \u043F\u0440\u043E\u0432\u043E\u0434\u0438\u043C \u0434\u0435\u043C\u043E \u0440\u0435\u043B\u0438\u0437\u0430?",
            multiple: false,
            options: [
              { id: "opt_1", text: "\u0421\u0435\u0433\u043E\u0434\u043D\u044F \u0432 17:00", voterIds: ["u_elena", "u_dmitry"] },
              { id: "opt_2", text: "\u0417\u0430\u0432\u0442\u0440\u0430 \u0432 11:00", voterIds: ["u_maria"] },
              { id: "opt_3", text: "\u0417\u0430\u0432\u0442\u0440\u0430 \u0432 15:30", voterIds: [] }
            ]
          },
          reactions: [],
          readBy: ["u_alexey", "u_maria", "u_dmitry", "u_elena"]
        }
      ],
      chat_arch: [
        {
          id: "msg_a1",
          chatId: "chat_arch",
          senderId: "u_maria",
          text: "\u0421\u0435\u0432\u0435\u0440\u043D\u0430\u044F \u0430\u0440\u0445\u0438\u0442\u0435\u043A\u0442\u0443\u0440\u0430 \u0443\u0447\u0438\u0442 \u0443\u0432\u0430\u0436\u0430\u0442\u044C \u043F\u0443\u0441\u0442\u043E\u0442\u0443 \u0438 \u0435\u0441\u0442\u0435\u0441\u0442\u0432\u0435\u043D\u043D\u044B\u0439 \u0441\u0432\u0435\u0442: \u043A\u043E\u0433\u0434\u0430 \u043C\u0430\u0442\u0435\u0440\u0438\u0430\u043B\u044B \u0447\u0435\u0441\u0442\u043D\u044B\u0435, \u043F\u0440\u043E\u0441\u0442\u0440\u0430\u043D\u0441\u0442\u0432\u0443 \u043D\u0435 \u043D\u0443\u0436\u043D\u044B \u043B\u0438\u0448\u043D\u0438\u0435 \u0443\u043A\u0440\u0430\u0448\u0435\u043D\u0438\u044F.",
          createdAt: now - day - 4 * hour,
          reactions: [
            { emoji: "\u2764\uFE0F", userIds: ["u_alexey", "u_maria"] },
            { emoji: "\u{1F44F}", userIds: ["u_elena"] }
          ],
          readBy: ["u_alexey", "u_maria"]
        },
        {
          id: "msg_a2",
          chatId: "chat_arch",
          senderId: "u_maria",
          text: "\u041D\u043E\u0432\u044B\u0439 \u043F\u0440\u043E\u0435\u043A\u0442 \u043B\u0435\u0441\u043D\u043E\u0433\u043E \u043F\u0430\u0432\u0438\u043B\u044C\u043E\u043D\u0430 \u043D\u0430 \u0441\u043A\u0430\u043B\u044C\u043D\u043E\u043C \u043F\u043B\u0430\u0442\u043E: \u043A\u043B\u0435\u0435\u043D\u044B\u0439 \u0431\u0440\u0443\u0441, \u043C\u0438\u043D\u0438\u043C\u0443\u043C \u0432\u0438\u0437\u0443\u0430\u043B\u044C\u043D\u043E\u0433\u043E \u0448\u0443\u043C\u0430 \u0438 \u043F\u0430\u043D\u043E\u0440\u0430\u043C\u0430 \u043D\u0430 \u0445\u0432\u043E\u0439\u043D\u0443\u044E \u0434\u043E\u043B\u0438\u043D\u0443.",
          createdAt: now - 35 * 6e4,
          attachments: [
            {
              id: "att_arch_1",
              kind: "image",
              name: "forest-pavilion.jpg",
              url: "/src/assets/images/media_nordic_pavilion_1796247800968.jpg",
              size: 514200,
              mimeType: "image/jpeg"
            }
          ],
          reactions: [{ emoji: "\u{1F525}", userIds: ["u_dmitry"] }],
          readBy: ["u_maria"]
        }
      ],
      chat_dmitry: [
        {
          id: "msg_d1",
          chatId: "chat_dmitry",
          senderId: "u_dmitry",
          text: "\u041F\u0440\u0438\u0432\u0435\u0442! \u041F\u043E\u0434\u043D\u044F\u043B WebSocket-\u0441\u0435\u0440\u0432\u0435\u0440 \u043D\u0430 \u043E\u0434\u043D\u043E\u043C \u043F\u043E\u0440\u0442\u0443 \u0441 Express, \u043F\u0438\u043D\u0433 \u0441\u0442\u0430\u0431\u0438\u043B\u044C\u043D\u044B\u0439.",
          createdAt: now - 22 * 6e4,
          reactions: [],
          readBy: ["u_dmitry"]
        },
        {
          id: "msg_d2",
          chatId: "chat_dmitry",
          senderId: "u_dmitry",
          text: "\u041C\u043E\u0436\u0435\u043C \u043F\u0440\u043E\u0432\u0435\u0440\u0438\u0442\u044C \u0434\u043E\u0441\u0442\u0430\u0432\u043A\u0443 \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u0439 \u0438 \u0440\u0435\u0430\u043A\u0446\u0438\u0438 \u0432 \u0434\u0432\u0443\u0445 \u0432\u043A\u043B\u0430\u0434\u043A\u0430\u0445 \u0441\u0440\u0430\u0437\u0443.",
          createdAt: now - 18 * 6e4,
          reactions: [],
          readBy: ["u_dmitry"]
        }
      ],
      chat_elena: [
        {
          id: "msg_e1",
          chatId: "chat_elena",
          senderId: "u_elena",
          text: "\u0421\u043F\u0430\u0441\u0438\u0431\u043E \u0437\u0430 \u043E\u0431\u043D\u043E\u0432\u043B\u0451\u043D\u043D\u044B\u0435 \u0438\u043A\u043E\u043D\u043A\u0438 \u043F\u0430\u043F\u043E\u043A, \u0432\u044B\u0433\u043B\u044F\u0434\u044F\u0442 \u043E\u0447\u0435\u043D\u044C \u0447\u0438\u0441\u0442\u043E!",
          createdAt: now - 2 * day,
          reactions: [{ emoji: "\u{1F44D}", userIds: ["u_alexey"] }],
          readBy: ["u_alexey", "u_elena"]
        }
      ]
    },
    onlineUserIds: ["u_alexey", "u_maria"],
    typingByChat: {}
  };
}

// server/db.ts
var import_meta = {};
function resolveProjectRoot() {
  const baseDir = typeof __dirname !== "undefined" ? __dirname : typeof import_meta?.url === "string" ? import_node_path.default.dirname((0, import_node_url.fileURLToPath)(import_meta.url)) : process.cwd();
  if (import_node_fs.default.existsSync(import_node_path.default.join(baseDir, "package.json"))) {
    return baseDir;
  }
  const parent = import_node_path.default.resolve(baseDir, "..");
  if (import_node_fs.default.existsSync(import_node_path.default.join(parent, "package.json"))) {
    return parent;
  }
  return process.cwd();
}
var ROOT_DIR = resolveProjectRoot();
var DATA_DIR = import_node_path.default.join(ROOT_DIR, ".data");
var UPLOAD_DIR = import_node_path.default.join(DATA_DIR, "uploads");
var DB_PATH = import_node_path.default.join(DATA_DIR, "telegra.db");
if (!import_node_fs.default.existsSync(DATA_DIR)) import_node_fs.default.mkdirSync(DATA_DIR, { recursive: true });
if (!import_node_fs.default.existsSync(UPLOAD_DIR)) import_node_fs.default.mkdirSync(UPLOAD_DIR, { recursive: true });
var driverPromise = null;
async function createDriver() {
  const mysqlDb = process.env.MYSQL_DATABASE?.trim();
  const mysqlUser = process.env.MYSQL_USER?.trim();
  if (mysqlDb && mysqlUser) {
    const socketFromEnv = process.env.MYSQL_SOCKET?.trim();
    const socketCandidates = [
      ...socketFromEnv ? [socketFromEnv] : [],
      "/tmp/mysql.sock",
      "/var/run/mysqld/mysqld.sock"
    ];
    const socketPath = socketCandidates.find((p) => import_node_fs.default.existsSync(p));
    const pool = import_promise.default.createPool({
      host: process.env.MYSQL_HOST?.trim() || "localhost",
      port: Number(process.env.MYSQL_PORT || 3306),
      ...socketPath ? { socketPath } : {},
      user: mysqlUser,
      password: process.env.MYSQL_PASSWORD ?? "",
      database: mysqlDb,
      charset: "utf8mb4",
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0
    });
    const ddlStatements = [
      `CREATE TABLE IF NOT EXISTS users (
        id VARCHAR(128) PRIMARY KEY,
        email VARCHAR(191) UNIQUE,
        name VARCHAR(255) NOT NULL,
        username VARCHAR(128) UNIQUE NOT NULL,
        phone VARCHAR(64) NOT NULL DEFAULT '',
        bio TEXT NOT NULL,
        avatar_url TEXT NULL,
        accent_color VARCHAR(32) NOT NULL DEFAULT '#2AABEE',
        public_key_jwk TEXT NULL,
        privacy_last_seen VARCHAR(32) NOT NULL DEFAULT 'everyone',
        privacy_avatar VARCHAR(32) NOT NULL DEFAULT 'everyone',
        privacy_calls VARCHAR(32) NOT NULL DEFAULT 'everyone',
        passcode_hash VARCHAR(255) NULL,
        last_seen BIGINT NOT NULL,
        created_at BIGINT NOT NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
      `CREATE TABLE IF NOT EXISTS auth_codes (
        email VARCHAR(191) PRIMARY KEY,
        code_hash VARCHAR(255) NOT NULL,
        salt VARCHAR(64) NOT NULL,
        expires_at BIGINT NOT NULL,
        attempts INT NOT NULL DEFAULT 0
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
      `CREATE TABLE IF NOT EXISTS sessions (
        token_hash VARCHAR(128) PRIMARY KEY,
        user_id VARCHAR(128) NOT NULL,
        created_at BIGINT NOT NULL,
        expires_at BIGINT NOT NULL,
        INDEX idx_sessions_user (user_id),
        CONSTRAINT fk_sessions_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
      `CREATE TABLE IF NOT EXISTS chats (
        id VARCHAR(128) PRIMARY KEY,
        type VARCHAR(32) NOT NULL,
        title VARCHAR(255) NOT NULL,
        username VARCHAR(128) NULL,
        description TEXT NOT NULL,
        avatar_url TEXT NULL,
        accent_color VARCHAR(32) NOT NULL DEFAULT '#2AABEE',
        verified TINYINT(1) NOT NULL DEFAULT 0,
        is_encrypted TINYINT(1) NOT NULL DEFAULT 0,
        subscriber_count INT NULL,
        pinned_message_id VARCHAR(128) NULL,
        member_ids_json LONGTEXT NOT NULL,
        pinned_by_json LONGTEXT NOT NULL,
        muted_by_json LONGTEXT NOT NULL,
        unread_by_json LONGTEXT NOT NULL,
        created_at BIGINT NOT NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
      `CREATE TABLE IF NOT EXISTS messages (
        id VARCHAR(128) PRIMARY KEY,
        chat_id VARCHAR(128) NOT NULL,
        sender_id VARCHAR(128) NOT NULL,
        text LONGTEXT NOT NULL,
        ciphertext LONGTEXT NULL,
        iv VARCHAR(128) NULL,
        is_encrypted TINYINT(1) NOT NULL DEFAULT 0,
        created_at BIGINT NOT NULL,
        edited_at BIGINT NULL,
        reply_to_id VARCHAR(128) NULL,
        forwarded_from_name VARCHAR(255) NULL,
        reactions_json LONGTEXT NOT NULL,
        attachments_json LONGTEXT NULL,
        poll_json LONGTEXT NULL,
        read_by_json LONGTEXT NOT NULL,
        INDEX idx_messages_chat (chat_id, created_at),
        CONSTRAINT fk_messages_chat FOREIGN KEY (chat_id) REFERENCES chats(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
      `CREATE TABLE IF NOT EXISTS uploaded_files (
        id VARCHAR(128) PRIMARY KEY,
        uploader_id VARCHAR(128) NOT NULL,
        original_name VARCHAR(255) NOT NULL,
        mime_type VARCHAR(255) NOT NULL,
        size BIGINT NOT NULL,
        stored_name VARCHAR(255) NOT NULL,
        created_at BIGINT NOT NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`
    ];
    for (const stmt of ddlStatements) {
      await pool.query(stmt);
    }
    return {
      dialect: "mysql",
      async queryAll(sql, params = []) {
        const [rows] = await pool.query(sql, params);
        return rows;
      },
      async queryOne(sql, params = []) {
        const [rows] = await pool.query(sql, params);
        const list = rows;
        return list[0];
      },
      async execute(sql, params = []) {
        await pool.query(sql, params);
      }
    };
  }
  const { DatabaseSync } = await import("node:sqlite");
  const sqlite = new DatabaseSync(DB_PATH);
  sqlite.exec("PRAGMA journal_mode = WAL;");
  sqlite.exec("PRAGMA foreign_keys = ON;");
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE,
      name TEXT NOT NULL,
      username TEXT UNIQUE NOT NULL,
      phone TEXT NOT NULL DEFAULT '',
      bio TEXT NOT NULL DEFAULT '',
      avatar_url TEXT,
      accent_color TEXT NOT NULL DEFAULT '#2AABEE',
      public_key_jwk TEXT,
      privacy_last_seen TEXT NOT NULL DEFAULT 'everyone',
      privacy_avatar TEXT NOT NULL DEFAULT 'everyone',
      privacy_calls TEXT NOT NULL DEFAULT 'everyone',
      passcode_hash TEXT,
      last_seen INTEGER NOT NULL,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS auth_codes (
      email TEXT PRIMARY KEY,
      code_hash TEXT NOT NULL,
      salt TEXT NOT NULL,
      expires_at INTEGER NOT NULL,
      attempts INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      expires_at INTEGER NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS chats (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL,
      title TEXT NOT NULL,
      username TEXT,
      description TEXT NOT NULL DEFAULT '',
      avatar_url TEXT,
      accent_color TEXT NOT NULL DEFAULT '#2AABEE',
      verified INTEGER NOT NULL DEFAULT 0,
      is_encrypted INTEGER NOT NULL DEFAULT 0,
      subscriber_count INTEGER,
      pinned_message_id TEXT,
      member_ids_json TEXT NOT NULL,
      pinned_by_json TEXT NOT NULL,
      muted_by_json TEXT NOT NULL,
      unread_by_json TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY,
      chat_id TEXT NOT NULL,
      sender_id TEXT NOT NULL,
      text TEXT NOT NULL DEFAULT '',
      ciphertext TEXT,
      iv TEXT,
      is_encrypted INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL,
      edited_at INTEGER,
      reply_to_id TEXT,
      forwarded_from_name TEXT,
      reactions_json TEXT NOT NULL DEFAULT '[]',
      attachments_json TEXT,
      poll_json TEXT,
      read_by_json TEXT NOT NULL DEFAULT '[]',
      FOREIGN KEY (chat_id) REFERENCES chats(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS uploaded_files (
      id TEXT PRIMARY KEY,
      uploader_id TEXT NOT NULL,
      original_name TEXT NOT NULL,
      mime_type TEXT NOT NULL,
      size INTEGER NOT NULL,
      stored_name TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );
  `);
  const bind = (params) => params.map((p) => p === void 0 ? null : p);
  return {
    dialect: "sqlite",
    async queryAll(sql, params = []) {
      return sqlite.prepare(sql).all(...bind(params));
    },
    async queryOne(sql, params = []) {
      return sqlite.prepare(sql).get(...bind(params));
    },
    async execute(sql, params = []) {
      sqlite.prepare(sql).run(...bind(params));
    }
  };
}
async function getDb() {
  if (!driverPromise) {
    driverPromise = createDriver();
  }
  return driverPromise;
}
async function getDatabaseDialect() {
  const db = await getDb();
  return db.dialect;
}
function safeJsonParse(raw, fallback) {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}
function hashSecret(value, salt) {
  const actualSalt = salt ?? import_node_crypto.default.randomBytes(16).toString("hex");
  const derived = import_node_crypto.default.scryptSync(value, actualSalt, 32).toString("hex");
  return { hash: derived, salt: actualSalt };
}
function verifySecret(value, hash, salt) {
  const candidate = import_node_crypto.default.scryptSync(value, salt, 32);
  const target = Buffer.from(hash, "hex");
  if (candidate.length !== target.length) return false;
  return import_node_crypto.default.timingSafeEqual(candidate, target);
}
function hashToken(token) {
  return import_node_crypto.default.createHash("sha256").update(token).digest("hex");
}
function rowToUser(row) {
  return {
    id: row.id,
    email: row.email ?? void 0,
    name: row.name,
    username: row.username,
    phone: row.phone,
    bio: row.bio,
    avatarUrl: row.avatar_url ?? void 0,
    accentColor: row.accent_color,
    publicKeyJwk: row.public_key_jwk ?? void 0,
    privacy: {
      lastSeen: row.privacy_last_seen,
      avatar: row.privacy_avatar,
      calls: row.privacy_calls,
      hasPasscode: Boolean(row.passcode_hash)
    },
    lastSeen: Number(row.last_seen)
  };
}
function rowToChat(row) {
  return {
    id: row.id,
    type: row.type,
    title: row.title,
    username: row.username ?? void 0,
    description: row.description,
    avatarUrl: row.avatar_url ?? void 0,
    accentColor: row.accent_color,
    verified: Boolean(row.verified),
    isEncrypted: Boolean(row.is_encrypted),
    subscriberCount: row.subscriber_count !== null && row.subscriber_count !== void 0 ? Number(row.subscriber_count) : void 0,
    pinnedMessageId: row.pinned_message_id ?? void 0,
    memberIds: safeJsonParse(row.member_ids_json, []),
    pinnedBy: safeJsonParse(row.pinned_by_json, []),
    mutedBy: safeJsonParse(row.muted_by_json, []),
    unreadBy: safeJsonParse(row.unread_by_json, {})
  };
}
function rowToMessage(row) {
  return {
    id: row.id,
    chatId: row.chat_id,
    senderId: row.sender_id,
    text: row.text,
    ciphertext: row.ciphertext ?? void 0,
    iv: row.iv ?? void 0,
    isEncrypted: Boolean(row.is_encrypted),
    createdAt: Number(row.created_at),
    editedAt: row.edited_at ? Number(row.edited_at) : void 0,
    replyToId: row.reply_to_id ?? void 0,
    forwardedFromName: row.forwarded_from_name ?? void 0,
    reactions: safeJsonParse(row.reactions_json, []),
    attachments: row.attachments_json ? safeJsonParse(row.attachments_json, void 0) : void 0,
    poll: row.poll_json ? safeJsonParse(row.poll_json, void 0) : void 0,
    readBy: safeJsonParse(row.read_by_json, [])
  };
}
async function seedDatabaseIfEmpty() {
  const db = await getDb();
  const countRow = await db.queryOne("SELECT COUNT(*) as cnt FROM users");
  if (countRow && Number(countRow.cnt) > 0) return;
  const seed = createSeedSnapshot();
  for (const u of seed.users) {
    await db.execute(
      `INSERT INTO users (id, email, name, username, phone, bio, avatar_url, accent_color, last_seen, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        u.id,
        u.email ?? `${u.id}@telegra.local`,
        u.name,
        u.username.toLowerCase(),
        u.phone,
        u.bio,
        u.avatarUrl ?? null,
        u.accentColor,
        u.lastSeen,
        Date.now()
      ]
    );
  }
  for (const c of seed.chats) {
    await db.execute(
      `INSERT INTO chats (id, type, title, username, description, avatar_url, accent_color, verified, is_encrypted, subscriber_count, pinned_message_id, member_ids_json, pinned_by_json, muted_by_json, unread_by_json, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        c.id,
        c.type,
        c.title,
        c.username ?? null,
        c.description,
        c.avatarUrl ?? null,
        c.accentColor,
        c.verified ? 1 : 0,
        c.isEncrypted ? 1 : 0,
        c.subscriberCount ?? null,
        c.pinnedMessageId ?? null,
        JSON.stringify(c.memberIds),
        JSON.stringify(c.pinnedBy),
        JSON.stringify(c.mutedBy),
        JSON.stringify(c.unreadBy),
        Date.now()
      ]
    );
  }
  for (const chatId of Object.keys(seed.messages)) {
    for (const m of seed.messages[chatId]) {
      await db.execute(
        `INSERT INTO messages (id, chat_id, sender_id, text, created_at, edited_at, reply_to_id, forwarded_from_name, reactions_json, attachments_json, poll_json, read_by_json)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          m.id,
          m.chatId,
          m.senderId,
          m.text,
          m.createdAt,
          m.editedAt ?? null,
          m.replyToId ?? null,
          m.forwardedFromName ?? null,
          JSON.stringify(m.reactions ?? []),
          m.attachments ? JSON.stringify(m.attachments) : null,
          m.poll ? JSON.stringify(m.poll) : null,
          JSON.stringify(m.readBy ?? [])
        ]
      );
    }
  }
}
async function getAllUsers() {
  const db = await getDb();
  const rows = await db.queryAll("SELECT * FROM users ORDER BY created_at ASC");
  return rows.map(rowToUser);
}
async function getUserById(userId) {
  const db = await getDb();
  const row = await db.queryOne("SELECT * FROM users WHERE id = ?", [userId]);
  return row ? rowToUser(row) : void 0;
}
async function getUserByEmail(email) {
  const db = await getDb();
  const row = await db.queryOne(
    "SELECT * FROM users WHERE LOWER(email) = LOWER(?)",
    [email.trim()]
  );
  return row ? rowToUser(row) : void 0;
}
async function searchUsersInDb(query) {
  const db = await getDb();
  const clean = query.trim().toLowerCase();
  if (!clean) return [];
  const withoutAt = clean.startsWith("@") ? clean.slice(1) : clean;
  const pattern = `%${withoutAt}%`;
  const rows = await db.queryAll(
    "SELECT * FROM users WHERE LOWER(username) LIKE ? OR LOWER(name) LIKE ? ORDER BY name ASC LIMIT 20",
    [pattern, pattern]
  );
  return rows.map(rowToUser);
}
async function saveUserProfile(userId, updates) {
  const db = await getDb();
  const existing = await getUserById(userId);
  if (!existing) return void 0;
  const nextName = updates.name !== void 0 ? updates.name.trim() : existing.name;
  let nextUsername = updates.username !== void 0 ? updates.username.trim().toLowerCase() : existing.username;
  if (nextUsername && !nextUsername.startsWith("@")) {
    nextUsername = `@${nextUsername}`;
  }
  const nextBio = updates.bio !== void 0 ? updates.bio.trim() : existing.bio;
  const nextAvatar = updates.avatarUrl !== void 0 ? updates.avatarUrl : existing.avatarUrl ?? null;
  const nextKey = updates.publicKeyJwk !== void 0 ? updates.publicKeyJwk : existing.publicKeyJwk ?? null;
  await db.execute(
    `UPDATE users
     SET name = ?, username = ?, bio = ?, avatar_url = ?, public_key_jwk = ?
     WHERE id = ?`,
    [nextName, nextUsername, nextBio, nextAvatar, nextKey, userId]
  );
  return getUserById(userId);
}
async function saveUserPrivacy(userId, privacy, newPasscode) {
  const db = await getDb();
  if (newPasscode !== void 0) {
    const encoded = newPasscode ? (() => {
      const { hash, salt } = hashSecret(newPasscode);
      return `${salt}:${hash}`;
    })() : null;
    await db.execute(
      `UPDATE users
       SET privacy_last_seen = ?, privacy_avatar = ?, privacy_calls = ?, passcode_hash = ?
       WHERE id = ?`,
      [privacy.lastSeen, privacy.avatar, privacy.calls, encoded, userId]
    );
  } else {
    await db.execute(
      `UPDATE users
       SET privacy_last_seen = ?, privacy_avatar = ?, privacy_calls = ?
       WHERE id = ?`,
      [privacy.lastSeen, privacy.avatar, privacy.calls, userId]
    );
  }
  return getUserById(userId);
}
async function verifyUserPasscode(userId, passcode) {
  const db = await getDb();
  const row = await db.queryOne(
    "SELECT passcode_hash FROM users WHERE id = ?",
    [userId]
  );
  if (!row || !row.passcode_hash) return true;
  const [salt, hash] = row.passcode_hash.split(":");
  if (!salt || !hash) return false;
  return verifySecret(passcode, hash, salt);
}
async function createEmailUser(input) {
  const db = await getDb();
  const now = Date.now();
  const id = `u_${import_node_crypto.default.randomBytes(6).toString("hex")}`;
  const cleanEmail = input.email.trim().toLowerCase();
  let cleanUsername = input.username.trim().toLowerCase().replace(/[^a-z0-9_@]/g, "");
  if (!cleanUsername.startsWith("@")) cleanUsername = `@${cleanUsername}`;
  if (cleanUsername.length < 3) {
    cleanUsername = `@user_${id.slice(2, 7)}`;
  }
  const dup = await db.queryOne(
    "SELECT id FROM users WHERE LOWER(username) = LOWER(?)",
    [cleanUsername]
  );
  if (dup) {
    cleanUsername = `${cleanUsername}_${id.slice(2, 5)}`;
  }
  const palette = ["#2AABEE", "#0EA5E9", "#6366F1", "#10B981", "#F59E0B", "#EC4899"];
  const accentColor = palette[Math.floor(Math.random() * palette.length)];
  await db.execute(
    `INSERT INTO users (id, email, name, username, phone, bio, avatar_url, accent_color, last_seen, created_at)
     VALUES (?, ?, ?, ?, '', ?, ?, ?, ?, ?)`,
    [
      id,
      cleanEmail,
      input.name.trim(),
      cleanUsername,
      "\u0412 \u0441\u0435\u0442\u0438 \u0447\u0435\u0440\u0435\u0437 \u0422\u0435\u043B\u0435\u0433\u0440\u0430",
      input.avatarUrl ?? null,
      accentColor,
      now,
      now
    ]
  );
  const savedChat = {
    id: `chat_saved_${id}`,
    type: "saved",
    title: "\u0418\u0437\u0431\u0440\u0430\u043D\u043D\u043E\u0435",
    description: "\u041B\u0438\u0447\u043D\u043E\u0435 \u043E\u0431\u043B\u0430\u0447\u043D\u043E\u0435 \u0445\u0440\u0430\u043D\u0438\u043B\u0438\u0449\u0435 \u0437\u0430\u043C\u0435\u0442\u043E\u043A \u0438 \u0444\u0430\u0439\u043B\u043E\u0432.",
    accentColor: "#2AABEE",
    memberIds: [id],
    pinnedBy: [id],
    mutedBy: [],
    unreadBy: {}
  };
  await saveNewChat(savedChat);
  const publicRooms = await db.queryAll(
    "SELECT * FROM chats WHERE id IN ('chat_product', 'chat_arch')"
  );
  for (const row of publicRooms) {
    const chat = rowToChat(row);
    if (!chat.memberIds.includes(id)) {
      chat.memberIds.push(id);
      await updateChat(chat);
    }
  }
  const created = await getUserById(id);
  return created;
}
async function getAllChats() {
  const db = await getDb();
  const rows = await db.queryAll("SELECT * FROM chats ORDER BY created_at DESC");
  return rows.map(rowToChat);
}
async function getChatById(chatId) {
  const db = await getDb();
  const row = await db.queryOne("SELECT * FROM chats WHERE id = ?", [chatId]);
  return row ? rowToChat(row) : void 0;
}
async function saveNewChat(chat) {
  const db = await getDb();
  const prefix = db.dialect === "mysql" ? "INSERT IGNORE INTO" : "INSERT OR IGNORE INTO";
  await db.execute(
    `${prefix} chats (id, type, title, username, description, avatar_url, accent_color, verified, is_encrypted, subscriber_count, pinned_message_id, member_ids_json, pinned_by_json, muted_by_json, unread_by_json, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      chat.id,
      chat.type,
      chat.title,
      chat.username ?? null,
      chat.description,
      chat.avatarUrl ?? null,
      chat.accentColor,
      chat.verified ? 1 : 0,
      chat.isEncrypted ? 1 : 0,
      chat.subscriberCount ?? null,
      chat.pinnedMessageId ?? null,
      JSON.stringify(chat.memberIds),
      JSON.stringify(chat.pinnedBy),
      JSON.stringify(chat.mutedBy),
      JSON.stringify(chat.unreadBy),
      Date.now()
    ]
  );
}
async function updateChat(chat) {
  const db = await getDb();
  await db.execute(
    `UPDATE chats
     SET title = ?, description = ?, pinned_message_id = ?, member_ids_json = ?, pinned_by_json = ?, muted_by_json = ?, unread_by_json = ?, is_encrypted = ?
     WHERE id = ?`,
    [
      chat.title,
      chat.description,
      chat.pinnedMessageId ?? null,
      JSON.stringify(chat.memberIds),
      JSON.stringify(chat.pinnedBy),
      JSON.stringify(chat.mutedBy),
      JSON.stringify(chat.unreadBy),
      chat.isEncrypted ? 1 : 0,
      chat.id
    ]
  );
}
async function getMessagesGroupedByChat() {
  const db = await getDb();
  const rows = await db.queryAll("SELECT * FROM messages ORDER BY created_at ASC");
  const grouped = {};
  for (const row of rows) {
    const msg = rowToMessage(row);
    if (!grouped[msg.chatId]) grouped[msg.chatId] = [];
    grouped[msg.chatId].push(msg);
  }
  return grouped;
}
async function getMessageById(messageId) {
  const db = await getDb();
  const row = await db.queryOne("SELECT * FROM messages WHERE id = ?", [messageId]);
  return row ? rowToMessage(row) : void 0;
}
async function insertMessage(msg) {
  const db = await getDb();
  const prefix = db.dialect === "mysql" ? "INSERT IGNORE INTO" : "INSERT OR IGNORE INTO";
  await db.execute(
    `${prefix} messages (id, chat_id, sender_id, text, ciphertext, iv, is_encrypted, created_at, edited_at, reply_to_id, forwarded_from_name, reactions_json, attachments_json, poll_json, read_by_json)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      msg.id,
      msg.chatId,
      msg.senderId,
      msg.text,
      msg.ciphertext ?? null,
      msg.iv ?? null,
      msg.isEncrypted ? 1 : 0,
      msg.createdAt,
      msg.editedAt ?? null,
      msg.replyToId ?? null,
      msg.forwardedFromName ?? null,
      JSON.stringify(msg.reactions ?? []),
      msg.attachments ? JSON.stringify(msg.attachments) : null,
      msg.poll ? JSON.stringify(msg.poll) : null,
      JSON.stringify(msg.readBy ?? [])
    ]
  );
}
async function updateMessage(msg) {
  const db = await getDb();
  await db.execute(
    `UPDATE messages
     SET text = ?, edited_at = ?, reactions_json = ?, poll_json = ?, read_by_json = ?
     WHERE id = ?`,
    [
      msg.text,
      msg.editedAt ?? null,
      JSON.stringify(msg.reactions ?? []),
      msg.poll ? JSON.stringify(msg.poll) : null,
      JSON.stringify(msg.readBy ?? []),
      msg.id
    ]
  );
}
async function deleteMessageById(messageId) {
  const db = await getDb();
  await db.execute("DELETE FROM messages WHERE id = ?", [messageId]);
}
async function createSessionForUser(userId) {
  const db = await getDb();
  const token = import_node_crypto.default.randomBytes(32).toString("hex");
  const tokenHash = hashToken(token);
  const now = Date.now();
  const expiresAt = now + 30 * 864e5;
  await db.execute(
    "INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)",
    [tokenHash, userId, now, expiresAt]
  );
  return token;
}
async function getUserBySessionToken(token) {
  const db = await getDb();
  const tokenHash = hashToken(token);
  const row = await db.queryOne(
    "SELECT user_id, expires_at FROM sessions WHERE token_hash = ?",
    [tokenHash]
  );
  if (!row || Number(row.expires_at) < Date.now()) return void 0;
  return getUserById(row.user_id);
}
async function deleteSessionToken(token) {
  const db = await getDb();
  await db.execute("DELETE FROM sessions WHERE token_hash = ?", [hashToken(token)]);
}
async function storeAuthCode(email, code) {
  const db = await getDb();
  const { hash, salt } = hashSecret(code);
  const expiresAt = Date.now() + 10 * 6e4;
  const cleanEmail = email.trim().toLowerCase();
  if (db.dialect === "mysql") {
    await db.execute(
      `INSERT INTO auth_codes (email, code_hash, salt, expires_at, attempts)
       VALUES (?, ?, ?, ?, 0)
       ON DUPLICATE KEY UPDATE code_hash = VALUES(code_hash), salt = VALUES(salt), expires_at = VALUES(expires_at), attempts = 0`,
      [cleanEmail, hash, salt, expiresAt]
    );
  } else {
    await db.execute(
      `INSERT INTO auth_codes (email, code_hash, salt, expires_at, attempts)
       VALUES (?, ?, ?, ?, 0)
       ON CONFLICT(email) DO UPDATE SET code_hash = excluded.code_hash, salt = excluded.salt, expires_at = excluded.expires_at, attempts = 0`,
      [cleanEmail, hash, salt, expiresAt]
    );
  }
}
async function verifyAuthCode(email, code) {
  const db = await getDb();
  const cleanEmail = email.trim().toLowerCase();
  const row = await db.queryOne("SELECT * FROM auth_codes WHERE email = ?", [cleanEmail]);
  if (!row) return { ok: false, error: "\u041A\u043E\u0434 \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043D\u0438\u044F \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D. \u0417\u0430\u043F\u0440\u043E\u0441\u0438\u0442\u0435 \u043D\u043E\u0432\u044B\u0439." };
  if (Number(row.expires_at) < Date.now()) {
    await db.execute("DELETE FROM auth_codes WHERE email = ?", [cleanEmail]);
    return { ok: false, error: "\u0421\u0440\u043E\u043A \u0434\u0435\u0439\u0441\u0442\u0432\u0438\u044F \u043A\u043E\u0434\u0430 \u0438\u0441\u0442\u0451\u043A. \u0417\u0430\u043F\u0440\u043E\u0441\u0438\u0442\u0435 \u043D\u043E\u0432\u044B\u0439." };
  }
  if (Number(row.attempts) >= 5) {
    return { ok: false, error: "\u0421\u043B\u0438\u0448\u043A\u043E\u043C \u043C\u043D\u043E\u0433\u043E \u043F\u043E\u043F\u044B\u0442\u043E\u043A. \u0417\u0430\u043F\u0440\u043E\u0441\u0438\u0442\u0435 \u043D\u043E\u0432\u044B\u0439 \u043A\u043E\u0434." };
  }
  const valid = verifySecret(code.trim(), row.code_hash, row.salt);
  if (!valid) {
    await db.execute("UPDATE auth_codes SET attempts = attempts + 1 WHERE email = ?", [
      cleanEmail
    ]);
    return { ok: false, error: "\u041D\u0435\u0432\u0435\u0440\u043D\u044B\u0439 \u043A\u043E\u0434 \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043D\u0438\u044F." };
  }
  await db.execute("DELETE FROM auth_codes WHERE email = ?", [cleanEmail]);
  return { ok: true };
}
async function saveUploadedFileRecord(record) {
  const db = await getDb();
  await db.execute(
    `INSERT INTO uploaded_files (id, uploader_id, original_name, mime_type, size, stored_name, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      record.id,
      record.uploaderId,
      record.originalName,
      record.mimeType,
      record.size,
      record.storedName,
      Date.now()
    ]
  );
}
async function getUploadedFileRecord(id) {
  const db = await getDb();
  const row = await db.queryOne("SELECT * FROM uploaded_files WHERE id = ?", [id]);
  if (!row) return void 0;
  return {
    id: row.id,
    uploaderId: row.uploader_id,
    originalName: row.original_name,
    mimeType: row.mime_type,
    size: Number(row.size),
    storedName: row.stored_name
  };
}
async function buildSnapshot(onlineUserIds, typingByChat2) {
  const [chats, messages, users] = await Promise.all([
    getAllChats(),
    getMessagesGroupedByChat(),
    getAllUsers()
  ]);
  for (const c of chats) {
    if (!messages[c.id]) messages[c.id] = [];
  }
  return {
    users,
    chats,
    messages,
    onlineUserIds,
    typingByChat: typingByChat2
  };
}

// server/mailer.ts
var import_nodemailer = __toESM(require("nodemailer"), 1);
function isSmtpConfigured() {
  return Boolean(
    process.env.SMTP_HOST?.trim() && process.env.SMTP_USER?.trim() && process.env.SMTP_PASS?.trim()
  );
}
async function sendVerificationEmail(to, code) {
  const host = process.env.SMTP_HOST?.trim();
  const port = Number(process.env.SMTP_PORT || 465);
  const secure = process.env.SMTP_SECURE !== void 0 ? process.env.SMTP_SECURE.toLowerCase() === "true" : port === 465;
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.trim();
  const from = process.env.SMTP_FROM?.trim() || user;
  if (!host || !user || !pass || !from) {
    throw new Error("SMTP is not configured");
  }
  const transporter = import_nodemailer.default.createTransport({
    host,
    port,
    secure,
    auth: { user, pass }
  });
  await transporter.sendMail({
    from: `"\u0422\u0435\u043B\u0435\u0433\u0440\u0430" <${from}>`,
    to,
    subject: `\u041A\u043E\u0434 \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043D\u0438\u044F \u0422\u0435\u043B\u0435\u0433\u0440\u0430: ${code}`,
    text: `\u0412\u0430\u0448 \u043E\u0434\u043D\u043E\u0440\u0430\u0437\u043E\u0432\u044B\u0439 \u043A\u043E\u0434 \u0434\u043B\u044F \u0432\u0445\u043E\u0434\u0430 \u0432 \u0422\u0435\u043B\u0435\u0433\u0440\u0430: ${code}
\u041A\u043E\u0434 \u0434\u0435\u0439\u0441\u0442\u0432\u0443\u0435\u0442 10 \u043C\u0438\u043D\u0443\u0442. \u041D\u0438\u043A\u043E\u043C\u0443 \u043D\u0435 \u0441\u043E\u043E\u0431\u0449\u0430\u0439\u0442\u0435 \u0435\u0433\u043E.`,
    html: `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 460px; margin: 0 auto; padding: 24px; background: #f4f6f9; border-radius: 16px;">
        <div style="background: #ffffff; padding: 24px; border-radius: 12px; border: 1px solid #e2e8f0;">
          <h2 style="margin: 0 0 12px; color: #0f172a; font-size: 18px;">\u041A\u043E\u0434 \u0432\u0445\u043E\u0434\u0430 \u0432 \u0422\u0435\u043B\u0435\u0433\u0440\u0430</h2>
          <p style="margin: 0 0 16px; color: #475569; font-size: 14px; line-height: 1.5;">
            \u0412\u0432\u0435\u0434\u0438\u0442\u0435 \u044D\u0442\u043E\u0442 6-\u0437\u043D\u0430\u0447\u043D\u044B\u0439 \u043A\u043E\u0434 \u0434\u043B\u044F \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043D\u0438\u044F \u044D\u043B\u0435\u043A\u0442\u0440\u043E\u043D\u043D\u043E\u0439 \u043F\u043E\u0447\u0442\u044B:
          </p>
          <div style="background: #eef8fe; color: #0284c7; font-family: monospace; font-size: 28px; font-weight: 700; letter-spacing: 6px; text-align: center; padding: 14px; border-radius: 10px;">
            ${code}
          </div>
          <p style="margin: 16px 0 0; color: #64748b; font-size: 12px;">
            \u041A\u043E\u0434 \u0434\u0435\u0439\u0441\u0442\u0432\u0443\u0435\u0442 10 \u043C\u0438\u043D\u0443\u0442. \u0415\u0441\u043B\u0438 \u0432\u044B \u043D\u0435 \u0437\u0430\u043F\u0440\u0430\u0448\u0438\u0432\u0430\u043B\u0438 \u0432\u0445\u043E\u0434, \u043F\u0440\u043E\u0441\u0442\u043E \u043F\u0440\u043E\u0438\u0433\u043D\u043E\u0440\u0438\u0440\u0443\u0439\u0442\u0435 \u044D\u0442\u043E \u043F\u0438\u0441\u044C\u043C\u043E.
          </p>
        </div>
      </div>
    `
  });
}

// server.ts
var import_meta2 = {};
function resolveAppRoot() {
  const baseDir = typeof __dirname !== "undefined" ? __dirname : typeof import_meta2?.url === "string" ? import_node_path2.default.dirname((0, import_node_url2.fileURLToPath)(import_meta2.url)) : process.cwd();
  if (import_node_fs2.default.existsSync(import_node_path2.default.join(baseDir, "package.json"))) {
    return baseDir;
  }
  const parent = import_node_path2.default.resolve(baseDir, "..");
  if (import_node_fs2.default.existsSync(import_node_path2.default.join(parent, "package.json"))) {
    return parent;
  }
  return process.cwd();
}
var APP_ROOT = resolveAppRoot();
var PORT = Number(process.env.PORT || 3e3);
var SESSION_COOKIE = "telegra_session";
function parseCookies(header) {
  const out = {};
  if (!header) return out;
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = decodeURIComponent(part.slice(idx + 1).trim());
    if (k) out[k] = v;
  }
  return out;
}
function getRequestToken(req) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    return authHeader.slice(7).trim();
  }
  const cookies = parseCookies(req.headers.cookie);
  return cookies[SESSION_COOKIE];
}
function verifyMutationOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return true;
  try {
    const originHost = new URL(origin).host;
    const host = req.headers["x-forwarded-host"] || req.headers.host;
    return !host || originHost === host;
  } catch {
    return false;
  }
}
function setSessionCookie(res, req, token) {
  const isHttps = req.secure || req.headers["x-forwarded-proto"] === "https" || (req.headers.host ?? "").includes("localhost");
  if (isHttps) {
    res.setHeader(
      "Set-Cookie",
      `${SESSION_COOKIE}=${encodeURIComponent(token)}; Path=/; Max-Age=2592000; HttpOnly; Secure; SameSite=None; Partitioned`
    );
  }
}
function toggleReaction(msg, emoji, userId) {
  const existing = msg.reactions.find((r) => r.emoji === emoji);
  let nextReactions = msg.reactions.map((r) => ({
    emoji: r.emoji,
    userIds: [...r.userIds]
  }));
  if (!existing) {
    nextReactions.push({ emoji, userIds: [userId] });
  } else if (existing.userIds.includes(userId)) {
    nextReactions = nextReactions.map(
      (r) => r.emoji === emoji ? { ...r, userIds: r.userIds.filter((id) => id !== userId) } : r
    ).filter((r) => r.userIds.length > 0);
  } else {
    nextReactions = nextReactions.map(
      (r) => r.emoji === emoji ? { ...r, userIds: [...r.userIds, userId] } : r
    );
  }
  return { ...msg, reactions: nextReactions };
}
function applyPollVote(msg, optionId, userId) {
  if (!msg.poll) return msg;
  const target = msg.poll.options.find((o) => o.id === optionId);
  if (!target) return msg;
  const alreadyVotedTarget = target.voterIds.includes(userId);
  const nextOptions = msg.poll.options.map((opt) => {
    if (msg.poll.multiple) {
      if (opt.id !== optionId) return opt;
      return {
        ...opt,
        voterIds: alreadyVotedTarget ? opt.voterIds.filter((id) => id !== userId) : [...opt.voterIds, userId]
      };
    }
    const without = opt.voterIds.filter((id) => id !== userId);
    if (opt.id === optionId && !alreadyVotedTarget) {
      return { ...opt, voterIds: [...without, userId] };
    }
    return { ...opt, voterIds: without };
  });
  return {
    ...msg,
    poll: { ...msg.poll, options: nextOptions }
  };
}
var sessions = /* @__PURE__ */ new Map();
var pollPresence = /* @__PURE__ */ new Map();
var typingByChat = {};
var eventLog = [];
var pollWaiters = /* @__PURE__ */ new Set();
var eventSeq = 0;
function getOnlineUserIds() {
  const now = Date.now();
  const ids = /* @__PURE__ */ new Set(["u_maria"]);
  for (const s of sessions.values()) {
    ids.add(s.userId);
  }
  for (const [uid, lastPing] of pollPresence.entries()) {
    if (now - lastPing < 45e3) {
      ids.add(uid);
    } else {
      pollPresence.delete(uid);
    }
  }
  return Array.from(ids);
}
function pushToRealtimeLog(event, targetUserId) {
  const seq = ++eventSeq;
  eventLog.push({ seq, targetUserId, event });
  if (eventLog.length > 500) {
    eventLog.splice(0, eventLog.length - 500);
  }
  for (const waiter of Array.from(pollWaiters)) {
    if (!targetUserId || targetUserId === waiter.userId) {
      clearTimeout(waiter.timer);
      pollWaiters.delete(waiter);
      if (!waiter.res.headersSent) {
        waiter.res.json({ seq, events: [event] });
      }
    }
  }
}
function broadcast(event) {
  pushToRealtimeLog(event);
  const payload = JSON.stringify(event);
  for (const client of sessions.keys()) {
    if (client.readyState === import_ws.WebSocket.OPEN) {
      client.send(payload);
    }
  }
}
function sendToUser(targetUserId, event) {
  pushToRealtimeLog(event, targetUserId);
  const payload = JSON.stringify(event);
  for (const [client, sess] of sessions.entries()) {
    if (sess.userId === targetUserId && client.readyState === import_ws.WebSocket.OPEN) {
      client.send(payload);
    }
  }
}
function sendToClient(ws, event) {
  if (ws.readyState === import_ws.WebSocket.OPEN) {
    ws.send(JSON.stringify(event));
  }
}
function clearTypingForUser(userId) {
  for (const chatId of Object.keys(typingByChat)) {
    const list = typingByChat[chatId] ?? [];
    if (list.includes(userId)) {
      const next = list.filter((id) => id !== userId);
      typingByChat[chatId] = next;
      broadcast({ type: "typing:update", chatId, userIds: next });
    }
  }
}
async function handleClientEvent(actingUserId, event, onIdentify) {
  switch (event.type) {
    case "auth:identify": {
      let targetId = event.userId;
      if (event.token) {
        const verified = await getUserBySessionToken(event.token);
        if (verified) targetId = verified.id;
      }
      if (await getUserById(targetId)) {
        clearTypingForUser(actingUserId);
        onIdentify?.(targetId);
        broadcast({ type: "presence:update", onlineUserIds: getOnlineUserIds() });
      }
      break;
    }
    case "message:send": {
      const chat = await getChatById(event.chatId);
      if (!chat) return;
      const incoming = event.message;
      if (await getMessageById(incoming.id)) return;
      const savedMsg = {
        ...incoming,
        senderId: actingUserId,
        createdAt: incoming.createdAt || Date.now(),
        reactions: incoming.reactions ?? [],
        readBy: [actingUserId]
      };
      await insertMessage(savedMsg);
      for (const memberId of chat.memberIds) {
        if (memberId !== actingUserId) {
          chat.unreadBy[memberId] = (chat.unreadBy[memberId] ?? 0) + 1;
        }
      }
      await updateChat(chat);
      const typing = typingByChat[event.chatId] ?? [];
      if (typing.includes(actingUserId)) {
        typingByChat[event.chatId] = typing.filter((id) => id !== actingUserId);
        broadcast({
          type: "typing:update",
          chatId: event.chatId,
          userIds: typingByChat[event.chatId]
        });
      }
      broadcast({ type: "message:created", chatId: event.chatId, message: savedMsg });
      broadcast({ type: "chat:updated", chat });
      break;
    }
    case "message:edit": {
      const target = await getMessageById(event.messageId);
      if (!target || target.senderId !== actingUserId) return;
      const updated = {
        ...target,
        text: event.text,
        editedAt: Date.now()
      };
      await updateMessage(updated);
      broadcast({ type: "message:updated", chatId: event.chatId, message: updated });
      break;
    }
    case "message:delete": {
      const target = await getMessageById(event.messageId);
      if (!target) return;
      await deleteMessageById(event.messageId);
      const chat = await getChatById(event.chatId);
      if (chat && chat.pinnedMessageId === event.messageId) {
        chat.pinnedMessageId = void 0;
        await updateChat(chat);
        broadcast({ type: "chat:updated", chat });
      }
      broadcast({ type: "message:deleted", chatId: event.chatId, messageId: event.messageId });
      break;
    }
    case "message:react": {
      const target = await getMessageById(event.messageId);
      if (!target) return;
      const updated = toggleReaction(target, event.emoji, actingUserId);
      await updateMessage(updated);
      broadcast({ type: "message:updated", chatId: event.chatId, message: updated });
      break;
    }
    case "poll:vote": {
      const target = await getMessageById(event.messageId);
      if (!target || !target.poll) return;
      const updated = applyPollVote(target, event.optionId, actingUserId);
      await updateMessage(updated);
      broadcast({ type: "message:updated", chatId: event.chatId, message: updated });
      break;
    }
    case "chat:read": {
      const chat = await getChatById(event.chatId);
      if (!chat) return;
      if ((chat.unreadBy[actingUserId] ?? 0) > 0) {
        chat.unreadBy[actingUserId] = 0;
        await updateChat(chat);
        broadcast({ type: "chat:updated", chat });
      }
      const snap = await buildSnapshot(getOnlineUserIds(), typingByChat);
      const list = snap.messages[event.chatId] ?? [];
      for (const m of list) {
        if (!m.readBy.includes(actingUserId)) {
          const updatedMsg = { ...m, readBy: [...m.readBy, actingUserId] };
          await updateMessage(updatedMsg);
          broadcast({ type: "message:updated", chatId: event.chatId, message: updatedMsg });
        }
      }
      break;
    }
    case "chat:typing": {
      const current = typingByChat[event.chatId] ?? [];
      const next = event.isTyping ? current.includes(actingUserId) ? current : [...current, actingUserId] : current.filter((id) => id !== actingUserId);
      typingByChat[event.chatId] = next;
      broadcast({ type: "typing:update", chatId: event.chatId, userIds: next });
      break;
    }
    case "chat:pin_message": {
      const chat = await getChatById(event.chatId);
      if (!chat) return;
      chat.pinnedMessageId = event.messageId;
      await updateChat(chat);
      broadcast({ type: "chat:updated", chat });
      break;
    }
    case "chat:toggle_pin": {
      const chat = await getChatById(event.chatId);
      if (!chat) return;
      const isPinned = chat.pinnedBy.includes(actingUserId);
      chat.pinnedBy = isPinned ? chat.pinnedBy.filter((id) => id !== actingUserId) : [...chat.pinnedBy, actingUserId];
      await updateChat(chat);
      broadcast({ type: "chat:updated", chat });
      break;
    }
    case "chat:toggle_mute": {
      const chat = await getChatById(event.chatId);
      if (!chat) return;
      const isMuted = chat.mutedBy.includes(actingUserId);
      chat.mutedBy = isMuted ? chat.mutedBy.filter((id) => id !== actingUserId) : [...chat.mutedBy, actingUserId];
      await updateChat(chat);
      broadcast({ type: "chat:updated", chat });
      break;
    }
    case "chat:create": {
      if (await getChatById(event.chat.id)) return;
      const newChat = {
        ...event.chat,
        memberIds: event.chat.memberIds.includes(actingUserId) ? event.chat.memberIds : [actingUserId, ...event.chat.memberIds]
      };
      await saveNewChat(newChat);
      broadcast({ type: "chat:created", chat: newChat });
      break;
    }
    case "profile:update": {
      const updated = await saveUserProfile(actingUserId, {
        name: event.name,
        bio: event.bio,
        username: event.username,
        avatarUrl: event.avatarUrl,
        publicKeyJwk: event.publicKeyJwk
      });
      if (updated) {
        broadcast({ type: "user:updated", user: updated });
      }
      break;
    }
    case "call:invite":
    case "call:accept":
    case "call:reject":
    case "call:offer":
    case "call:answer":
    case "call:ice":
    case "call:end":
    case "call:media-state": {
      const forwarded = {
        type: event.type,
        payload: {
          ...event.payload,
          fromUserId: actingUserId
        }
      };
      sendToUser(event.payload.toUserId, forwarded);
      break;
    }
  }
}
async function startServer() {
  await seedDatabaseIfEmpty();
  const dialect = await getDatabaseDialect();
  const app = (0, import_express.default)();
  app.set("trust proxy", true);
  app.use(import_express.default.json({ limit: "30mb" }));
  app.get("/api/health", (_req, res) => {
    res.json({
      ok: true,
      db: dialect,
      smtpConfigured: isSmtpConfigured(),
      onlineUsers: getOnlineUserIds().length
    });
  });
  app.get("/api/snapshot", async (_req, res) => {
    const snap = await buildSnapshot(getOnlineUserIds(), typingByChat);
    res.json({ ...snap, realtimeSeq: eventSeq });
  });
  app.get("/api/realtime/poll", async (req, res) => {
    const since = Number(req.query.since || 0);
    const token = getRequestToken(req);
    const sessionUser = token ? await getUserBySessionToken(token) : void 0;
    const requestedUid = typeof req.query.userId === "string" ? req.query.userId : "u_alexey";
    const userId = sessionUser?.id ?? requestedUid;
    if (await getUserById(userId)) {
      const wasOnline = pollPresence.has(userId);
      pollPresence.set(userId, Date.now());
      if (!wasOnline) {
        broadcast({ type: "presence:update", onlineUserIds: getOnlineUserIds() });
      }
    }
    const pending = eventLog.filter(
      (item) => item.seq > since && (!item.targetUserId || item.targetUserId === userId)
    );
    if (pending.length > 0) {
      res.json({
        seq: pending[pending.length - 1].seq,
        events: pending.map((i) => i.event)
      });
      return;
    }
    const timer = setTimeout(() => {
      pollWaiters.delete(waiter);
      if (!res.headersSent) {
        res.json({ seq: eventSeq, events: [] });
      }
    }, 2e4);
    const waiter = { userId, res, timer };
    pollWaiters.add(waiter);
    req.on("close", () => {
      clearTimeout(timer);
      pollWaiters.delete(waiter);
    });
  });
  app.post("/api/realtime/event", async (req, res) => {
    if (!verifyMutationOrigin(req)) {
      res.status(403).json({ error: "\u041D\u0435\u0434\u043E\u043F\u0443\u0441\u0442\u0438\u043C\u044B\u0439 \u0438\u0441\u0442\u043E\u0447\u043D\u0438\u043A \u0437\u0430\u043F\u0440\u043E\u0441\u0430" });
      return;
    }
    const token = getRequestToken(req);
    const sessionUser = token ? await getUserBySessionToken(token) : void 0;
    const requestedUid = typeof req.body?.userId === "string" ? req.body.userId : "u_alexey";
    const actingUserId = sessionUser?.id ?? requestedUid;
    const event = req.body?.event;
    if (!event || typeof event.type !== "string") {
      res.status(400).json({ error: "\u041D\u0435\u043A\u043E\u0440\u0440\u0435\u043A\u0442\u043D\u043E\u0435 \u0441\u043E\u0431\u044B\u0442\u0438\u0435" });
      return;
    }
    if (!await getUserById(actingUserId)) {
      res.status(401).json({ error: "\u041F\u043E\u043B\u044C\u0437\u043E\u0432\u0430\u0442\u0435\u043B\u044C \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D" });
      return;
    }
    pollPresence.set(actingUserId, Date.now());
    await handleClientEvent(actingUserId, event);
    res.json({ ok: true, seq: eventSeq });
  });
  app.get("/api/auth/session", async (req, res) => {
    const token = getRequestToken(req);
    if (!token) {
      res.json({ authenticated: false, user: null });
      return;
    }
    const user = await getUserBySessionToken(token);
    if (!user) {
      res.json({ authenticated: false, user: null });
      return;
    }
    res.json({ authenticated: true, user });
  });
  app.post("/api/auth/request-code", async (req, res) => {
    if (!verifyMutationOrigin(req)) {
      res.status(403).json({ error: "\u041D\u0435\u0434\u043E\u043F\u0443\u0441\u0442\u0438\u043C\u044B\u0439 \u0438\u0441\u0442\u043E\u0447\u043D\u0438\u043A \u0437\u0430\u043F\u0440\u043E\u0441\u0430" });
      return;
    }
    const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    if (!emailRegex.test(email)) {
      res.status(400).json({ error: "\u0412\u0432\u0435\u0434\u0438\u0442\u0435 \u043A\u043E\u0440\u0440\u0435\u043A\u0442\u043D\u044B\u0439 \u0430\u0434\u0440\u0435\u0441 \u044D\u043B\u0435\u043A\u0442\u0440\u043E\u043D\u043D\u043E\u0439 \u043F\u043E\u0447\u0442\u044B" });
      return;
    }
    const code = String(import_node_crypto2.default.randomInt(1e5, 999999));
    await storeAuthCode(email, code);
    const existing = await getUserByEmail(email);
    const hasSmtp = isSmtpConfigured();
    if (hasSmtp) {
      try {
        await sendVerificationEmail(email, code);
      } catch (err) {
        console.error("SMTP email send failed:", err);
        res.status(502).json({
          error: "\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u043E\u0442\u043F\u0440\u0430\u0432\u0438\u0442\u044C \u043F\u0438\u0441\u044C\u043C\u043E \u0447\u0435\u0440\u0435\u0437 SMTP-\u0441\u0435\u0440\u0432\u0435\u0440 \u0445\u043E\u0441\u0442\u0438\u043D\u0433\u0430."
        });
        return;
      }
    }
    res.json({
      ok: true,
      isNewUser: !existing,
      smtpConfigured: hasSmtp,
      previewCode: hasSmtp ? void 0 : code
    });
  });
  app.post("/api/auth/verify-code", async (req, res) => {
    if (!verifyMutationOrigin(req)) {
      res.status(403).json({ error: "\u041D\u0435\u0434\u043E\u043F\u0443\u0441\u0442\u0438\u043C\u044B\u0439 \u0438\u0441\u0442\u043E\u0447\u043D\u0438\u043A \u0437\u0430\u043F\u0440\u043E\u0441\u0430" });
      return;
    }
    const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const code = typeof req.body?.code === "string" ? req.body.code.trim() : "";
    const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
    const username = typeof req.body?.username === "string" ? req.body.username.trim() : "";
    const avatarUrl = typeof req.body?.avatarUrl === "string" ? req.body.avatarUrl.trim() : void 0;
    if (!email || !code) {
      res.status(400).json({ error: "\u0423\u043A\u0430\u0436\u0438\u0442\u0435 email \u0438 \u043A\u043E\u0434 \u043F\u043E\u0434\u0442\u0432\u0435\u0440\u0436\u0434\u0435\u043D\u0438\u044F" });
      return;
    }
    const verification = await verifyAuthCode(email, code);
    if (!verification.ok) {
      res.status(400).json({ error: verification.error ?? "\u041D\u0435\u0432\u0435\u0440\u043D\u044B\u0439 \u043A\u043E\u0434" });
      return;
    }
    let user = await getUserByEmail(email);
    let isNew = false;
    if (!user) {
      if (name.length < 2) {
        res.status(400).json({ error: "\u0412\u0432\u0435\u0434\u0438\u0442\u0435 \u0432\u0430\u0448\u0435 \u0438\u043C\u044F (\u043C\u0438\u043D\u0438\u043C\u0443\u043C 2 \u0441\u0438\u043C\u0432\u043E\u043B\u0430)" });
        return;
      }
      user = await createEmailUser({
        email,
        name,
        username: username || email.split("@")[0],
        avatarUrl
      });
      isNew = true;
      broadcast({ type: "user:created", user });
      const snap = await buildSnapshot(getOnlineUserIds(), typingByChat);
      for (const c of snap.chats) {
        broadcast({ type: "chat:updated", chat: c });
      }
    }
    const token = await createSessionForUser(user.id);
    setSessionCookie(res, req, token);
    res.json({ ok: true, isNew, user, token });
  });
  app.post("/api/auth/logout", async (req, res) => {
    if (!verifyMutationOrigin(req)) {
      res.status(403).json({ error: "\u041D\u0435\u0434\u043E\u043F\u0443\u0441\u0442\u0438\u043C\u044B\u0439 \u0438\u0441\u0442\u043E\u0447\u043D\u0438\u043A \u0437\u0430\u043F\u0440\u043E\u0441\u0430" });
      return;
    }
    const token = getRequestToken(req);
    if (token) await deleteSessionToken(token);
    res.setHeader(
      "Set-Cookie",
      `${SESSION_COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=None; Partitioned`
    );
    res.json({ ok: true });
  });
  app.get("/api/users/search", async (req, res) => {
    const q = typeof req.query.q === "string" ? req.query.q : "";
    const results = await searchUsersInDb(q);
    res.json({ users: results });
  });
  app.put("/api/privacy", async (req, res) => {
    if (!verifyMutationOrigin(req)) {
      res.status(403).json({ error: "\u041D\u0435\u0434\u043E\u043F\u0443\u0441\u0442\u0438\u043C\u044B\u0439 \u0438\u0441\u0442\u043E\u0447\u043D\u0438\u043A \u0437\u0430\u043F\u0440\u043E\u0441\u0430" });
      return;
    }
    const token = getRequestToken(req);
    const sessionUser = token ? await getUserBySessionToken(token) : void 0;
    const requestedUserId = typeof req.body?.userId === "string" ? req.body.userId : void 0;
    const targetUserId = sessionUser?.id ?? requestedUserId;
    if (!targetUserId || !await getUserById(targetUserId)) {
      res.status(401).json({ error: "\u041F\u043E\u043B\u044C\u0437\u043E\u0432\u0430\u0442\u0435\u043B\u044C \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D" });
      return;
    }
    const privacy = req.body?.privacy;
    if (!privacy) {
      res.status(400).json({ error: "\u041D\u0435\u043A\u043E\u0440\u0440\u0435\u043A\u0442\u043D\u044B\u0435 \u043D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0438 \u043F\u0440\u0438\u0432\u0430\u0442\u043D\u043E\u0441\u0442\u0438" });
      return;
    }
    const newPasscode = typeof req.body?.newPasscode === "string" ? req.body.newPasscode : req.body?.newPasscode === null ? null : void 0;
    const updated = await saveUserPrivacy(targetUserId, privacy, newPasscode);
    if (updated) {
      broadcast({ type: "user:updated", user: updated });
    }
    res.json({ ok: true, user: updated });
  });
  app.post("/api/privacy/verify-passcode", async (req, res) => {
    const userId = typeof req.body?.userId === "string" ? req.body.userId : "";
    const passcode = typeof req.body?.passcode === "string" ? req.body.passcode : "";
    const valid = await verifyUserPasscode(userId, passcode);
    if (!valid) {
      res.status(403).json({ ok: false, error: "\u041D\u0435\u0432\u0435\u0440\u043D\u044B\u0439 \u043A\u043E\u0434-\u043F\u0430\u0440\u043E\u043B\u044C" });
      return;
    }
    res.json({ ok: true });
  });
  app.post("/api/upload", async (req, res) => {
    if (!verifyMutationOrigin(req)) {
      res.status(403).json({ error: "\u041D\u0435\u0434\u043E\u043F\u0443\u0441\u0442\u0438\u043C\u044B\u0439 \u0438\u0441\u0442\u043E\u0447\u043D\u0438\u043A \u0437\u0430\u043F\u0440\u043E\u0441\u0430" });
      return;
    }
    const name = typeof req.body?.name === "string" ? req.body.name : "file.bin";
    const mimeType = typeof req.body?.mimeType === "string" ? req.body.mimeType : "application/octet-stream";
    const dataBase64 = typeof req.body?.dataBase64 === "string" ? req.body.dataBase64 : "";
    const uploaderId = typeof req.body?.uploaderId === "string" ? req.body.uploaderId : "u_alexey";
    if (!dataBase64) {
      res.status(400).json({ error: "\u041F\u0443\u0441\u0442\u043E\u0439 \u0444\u0430\u0439\u043B" });
      return;
    }
    const cleanBase64 = dataBase64.includes(",") ? dataBase64.split(",")[1] : dataBase64;
    const buffer = Buffer.from(cleanBase64, "base64");
    if (buffer.byteLength > 25 * 1024 * 1024) {
      res.status(413).json({ error: "\u0420\u0430\u0437\u043C\u0435\u0440 \u0444\u0430\u0439\u043B\u0430 \u043D\u0435 \u0434\u043E\u043B\u0436\u0435\u043D \u043F\u0440\u0435\u0432\u044B\u0448\u0430\u0442\u044C 25 \u041C\u0411" });
      return;
    }
    const id = `file_${import_node_crypto2.default.randomBytes(8).toString("hex")}`;
    const safeExt = import_node_path2.default.basename(name).replace(/[^a-zA-Z0-9._-]/g, "_");
    const storedName = `${id}_${safeExt}`;
    const resolvedPath = import_node_path2.default.resolve(UPLOAD_DIR, storedName);
    if (!resolvedPath.startsWith(UPLOAD_DIR + import_node_path2.default.sep)) {
      res.status(400).json({ error: "\u041D\u0435\u043A\u043E\u0440\u0440\u0435\u043A\u0442\u043D\u043E\u0435 \u0438\u043C\u044F \u0444\u0430\u0439\u043B\u0430" });
      return;
    }
    import_node_fs2.default.writeFileSync(resolvedPath, buffer);
    await saveUploadedFileRecord({
      id,
      uploaderId,
      originalName: import_node_path2.default.basename(name),
      mimeType,
      size: buffer.byteLength,
      storedName
    });
    res.json({
      id,
      url: `/api/files/${id}`,
      name: import_node_path2.default.basename(name),
      mimeType,
      size: buffer.byteLength
    });
  });
  app.get("/api/files/:id", async (req, res) => {
    const id = req.params.id.replace(/[^a-zA-Z0-9_-]/g, "");
    const record = await getUploadedFileRecord(id);
    if (!record) {
      res.status(404).json({ error: "\u0424\u0430\u0439\u043B \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D" });
      return;
    }
    const resolvedPath = import_node_path2.default.resolve(UPLOAD_DIR, record.storedName);
    if (!resolvedPath.startsWith(UPLOAD_DIR + import_node_path2.default.sep) || !import_node_fs2.default.existsSync(resolvedPath)) {
      res.status(404).json({ error: "\u0424\u0430\u0439\u043B \u043D\u0435 \u043D\u0430\u0439\u0434\u0435\u043D \u043D\u0430 \u0434\u0438\u0441\u043A\u0435" });
      return;
    }
    const forceDownload = req.query.download === "1";
    const rawMime = (record.mimeType || "application/octet-stream").toLowerCase();
    const isUnsafeInlineMime = rawMime.includes("html") || rawMime.includes("svg") || rawMime.includes("javascript") || rawMime.includes("xml");
    res.setHeader(
      "Content-Type",
      isUnsafeInlineMime ? "application/octet-stream" : rawMime
    );
    res.setHeader("X-Content-Type-Options", "nosniff");
    if (forceDownload || isUnsafeInlineMime) {
      res.setHeader(
        "Content-Disposition",
        `attachment; filename*=UTF-8''${encodeURIComponent(record.originalName)}`
      );
    }
    res.sendFile(resolvedPath);
  });
  const server = import_node_http.default.createServer(app);
  const wss = new import_ws.WebSocketServer({ server, path: "/ws" });
  wss.on("connection", async (ws) => {
    sessions.set(ws, { ws, userId: "u_alexey" });
    const snap = await buildSnapshot(getOnlineUserIds(), typingByChat);
    sendToClient(ws, {
      type: "state:init",
      snapshot: snap
    });
    broadcast({ type: "presence:update", onlineUserIds: getOnlineUserIds() });
    ws.on("message", async (raw) => {
      try {
        const event = JSON.parse(raw.toString());
        const session = sessions.get(ws);
        if (!session) return;
        await handleClientEvent(session.userId, event, (resolvedId) => {
          session.userId = resolvedId;
        });
      } catch (err) {
        console.error("Invalid WS message:", err);
      }
    });
    ws.on("close", () => {
      const session = sessions.get(ws);
      sessions.delete(ws);
      if (session) {
        clearTypingForUser(session.userId);
      }
      broadcast({ type: "presence:update", onlineUserIds: getOnlineUserIds() });
    });
  });
  const isBundledCjs = typeof __dirname !== "undefined";
  if (process.env.NODE_ENV !== "production" && !isBundledCjs) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distDir = import_node_path2.default.join(APP_ROOT, "dist");
    app.use(import_express.default.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(import_node_path2.default.join(distDir, "index.html"));
    });
  }
  const usersCount = (await getAllUsers()).length;
  const onListen = () => {
    console.log(
      `Telegra server listening on port ${PORT} (db=${dialect}, smtp=${isSmtpConfigured()})`
    );
    console.log(`Loaded ${usersCount} users from database`);
  };
  if (process.env.PASSENGER_APP_ENV) {
    server.listen(PORT, onListen);
  } else {
    server.listen(PORT, "0.0.0.0", onListen);
  }
}
startServer().catch((err) => {
  console.error("Server failed to start:", err);
  process.exit(1);
});
