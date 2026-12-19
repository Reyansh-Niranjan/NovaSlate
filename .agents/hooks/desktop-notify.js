#!/usr/bin/env node
/**
 * R2 Hook: desktop-notify.js
 * Event: Stop
 *
 * Non-blocking Windows desktop toast notification when a turn finishes.
 * Clean no-op on non-Windows, CI/headless environments, or when R2_NO_NOTIFY=1.
 * Zero external dependencies. Windows-safe.
 */

import path from "node:path";
import { spawn } from "node:child_process";
import { readStdinJson, resolveWorkspaceDir } from "./hook-utils.js";

function isHeadless() {
  if (process.platform !== "win32") return true;
  if (process.env.R2_NO_NOTIFY === "1") return true;
  if (process.env.CI || process.env.GITHUB_ACTIONS || process.env.TF_BUILD) return true;
  if (!process.env.SESSIONNAME && !process.env.WT_SESSION && !process.env.USERPROFILE) return true;
  return false;
}

function escapeXml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function main() {
  const payload = readStdinJson();

  if (!isHeadless()) {
    try {
      const rootDir = resolveWorkspaceDir(payload);
      const workspace = escapeXml(path.basename(rootDir) || "R2");
      const psScript = [
        "[Windows.UI.Notifications.ToastNotificationManager, Windows.UI.Notifications, ContentType = WindowsRuntime] | Out-Null;",
        "[Windows.Data.Xml.Dom.XmlDocument, Windows.Data.Xml.Dom.XmlDocument, ContentType = WindowsRuntime] | Out-Null;",
        `$xml = New-Object Windows.Data.Xml.Dom.XmlDocument;`,
        `$xml.LoadXml('<toast><visual><binding template="ToastText02"><text id="1">R2 (${workspace})</text><text id="2">Task finished and ready for review.</text></binding></visual></toast>');`,
        `$toast = [Windows.UI.Notifications.ToastNotification]::new($xml);`,
        `[Windows.UI.Notifications.ToastNotificationManager]::CreateToastNotifier('Windows PowerShell').Show($toast);`,
      ].join(" ");

      const child = spawn(
        "powershell.exe",
        ["-NoProfile", "-NonInteractive", "-WindowStyle", "Hidden", "-Command", psScript],
        {
          detached: true,
          stdio: "ignore",
          windowsHide: true,
        }
      );
      child.unref();
    } catch {
      // Non-fatal no-op if WinRT toast is unavailable
    }
  }

  process.stdout.write("{}\n");
}

main();
