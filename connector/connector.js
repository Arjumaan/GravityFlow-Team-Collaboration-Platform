#!/usr/bin/env node
/* eslint-disable @typescript-eslint/no-require-imports */
/* eslint-disable @typescript-eslint/no-unused-vars */
/**
 * GravityFlow — Antigravity Workspace Connector
 *
 * A lightweight daemon that runs on a developer's machine inside
 * their Antigravity workspace. It captures terminal output and
 * agent conversation logs, then streams them to the GravityFlow
 * backend over a WebSocket connection.
 *
 * Usage:
 *   node connector.js --server ws://localhost:3000/api/ws --room alex-workspace
 *
 * Environment Variables:
 *   GRAVITYFLOW_SERVER  — WebSocket URL (default: ws://localhost:3000/api/ws)
 *   GRAVITYFLOW_ROOM    — Room/developer ID (default: "default")
 *   GRAVITYFLOW_TOKEN   — Auth token for secure connections (optional)
 */

const WebSocket = require("ws")
const { spawn } = require("child_process")
const fs = require("fs")
const path = require("path")
const readline = require("readline")

// ─── Config ──────────────────────────────────────────────
const args = process.argv.slice(2)
function getArg(name, fallback) {
  const idx = args.indexOf(name)
  return idx !== -1 && args[idx + 1] ? args[idx + 1] : fallback
}

const SERVER_URL = getArg("--server", process.env.GRAVITYFLOW_SERVER || "ws://localhost:3000/api/ws")
const ROOM = getArg("--room", process.env.GRAVITYFLOW_ROOM || "default")
const TOKEN = getArg("--token", process.env.GRAVITYFLOW_TOKEN || "")

// ─── WebSocket Connection ────────────────────────────────
let ws = null
let reconnectAttempts = 0
const MAX_RECONNECT = 20
const RECONNECT_DELAY = 3000

function connect() {
  const url = `${SERVER_URL}?room=${encodeURIComponent(ROOM)}${TOKEN ? `&token=${TOKEN}` : ""}`
  console.log(`[GravityFlow Connector] Connecting to ${SERVER_URL} (room: ${ROOM})...`)
  ws = new WebSocket(url)

  ws.on("open", () => {
    console.log("[GravityFlow Connector] ✓ Connected")
    reconnectAttempts = 0
    ws.send(JSON.stringify({ type: "join", room: ROOM, role: "producer" }))
  })

  ws.on("close", () => {
    console.log("[GravityFlow Connector] Disconnected")
    scheduleReconnect()
  })

  ws.on("error", (err) => {
    console.error("[GravityFlow Connector] Error:", err.message)
  })
}

function scheduleReconnect() {
  if (reconnectAttempts >= MAX_RECONNECT) {
    console.error("[GravityFlow Connector] Max reconnect attempts reached. Exiting.")
    process.exit(1)
  }
  reconnectAttempts++
  setTimeout(connect, RECONNECT_DELAY)
}

function send(type, payload) {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify({
      type,
      room: ROOM,
      timestamp: new Date().toISOString(),
      payload,
    }))
  }
}

// ─── Terminal Capture ────────────────────────────────────
// Reads stdin line-by-line and forwards each line as a terminal event.
// In production, this would hook into a PTY or shell process.

function startTerminalCapture() {
  const rl = readline.createInterface({ input: process.stdin })
  rl.on("line", (line) => {
    send("terminal", { text: line })
  })
  console.log("[GravityFlow Connector] Terminal capture active (reading stdin)")
}

// ─── Agent Log Watcher ───────────────────────────────────
// Watches a log file for new lines and streams them as agent_chat events.
// Typical log path: ~/.gemini/antigravity/brain/<id>/.system_generated/logs/overview.txt

const LOG_FILE = getArg("--log-file", process.env.GRAVITYFLOW_LOG_FILE || "")

function startLogWatcher() {
  if (!LOG_FILE) {
    console.log("[GravityFlow Connector] No --log-file specified, skipping agent log watcher.")
    return
  }

  if (!fs.existsSync(LOG_FILE)) {
    console.warn(`[GravityFlow Connector] Log file not found: ${LOG_FILE}`)
    return
  }

  console.log(`[GravityFlow Connector] Watching agent log: ${LOG_FILE}`)

  let fileSize = fs.statSync(LOG_FILE).size

  fs.watchFile(LOG_FILE, { interval: 500 }, (curr, prev) => {
    if (curr.size > prev.size) {
      const stream = fs.createReadStream(LOG_FILE, {
        start: prev.size,
        end: curr.size - 1,
        encoding: "utf-8",
      })

      let chunk = ""
      stream.on("data", (data) => { chunk += data })
      stream.on("end", () => {
        const lines = chunk.split("\n").filter(Boolean)
        lines.forEach((line) => {
          send("agent_chat", { text: line })
        })
      })
    }
  })
}

// ─── Heartbeat ───────────────────────────────────────────
setInterval(() => {
  send("heartbeat", { uptime: process.uptime() })
}, 15000)

// ─── Bootstrap ───────────────────────────────────────────
connect()
startTerminalCapture()
startLogWatcher()

console.log(`
╔════════════════════════════════════════════════╗
║   GravityFlow Workspace Connector — Running   ║
║                                                ║
║   Server : ${SERVER_URL.padEnd(35)}║
║   Room   : ${ROOM.padEnd(35)}║
║   Log    : ${(LOG_FILE || "N/A").padEnd(35)}║
╚════════════════════════════════════════════════╝
`)
