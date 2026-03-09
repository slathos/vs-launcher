import { ipcMain, dialog, app, shell } from "electron"
import { platform } from "os"
import fse from "fs-extra"

import { IPC_CHANNELS } from "@src/ipc/ipcChannels"
import { logMessage } from "@src/utils/logManager"
import { setShouldPreventClose } from "@src/utils/shouldPreventClose"

ipcMain.handle(IPC_CHANNELS.UTILS.GET_APP_VERSION, () => {
  return app.getVersion()
})

ipcMain.handle(IPC_CHANNELS.UTILS.GET_OS, () => {
  return platform()
})

ipcMain.on(IPC_CHANNELS.UTILS.LOG_MESSAGE, (_event, mode: ErrorTypes, message: string): void => {
  logMessage(mode, message)
})

ipcMain.on(IPC_CHANNELS.UTILS.SET_PREVENT_APP_CLOSE, (_event, action: "add" | "remove", id: string, desc: string) => {
  setShouldPreventClose(action, id, desc)
})

ipcMain.on(IPC_CHANNELS.UTILS.OPEN_ON_BROWSER, (_event, url: string): void => {
  logMessage("info", `[back] [ipc] [ipc/handlers/utilsHandlers.ts] [OPEN_ON_BROWSER] Opening ${url} on the default browser.`)

  shell.openExternal(url)
})

ipcMain.handle(IPC_CHANNELS.UTILS.SELECT_FOLDER_DIALOG, async (_event, options?: { type?: "file" | "folder"; mode?: "single" | "multi"; extensions?: string[] }): Promise<string[]> => {
  logMessage("info", `[back] [ipc] [ipc/handlers/utilsHandlers.ts] [SELECT_FOLDER_DIALOG] Opening folder selection.`)

  const properties: ("openFile" | "openDirectory" | "multiSelections")[] = [options?.type === "file" ? "openFile" : "openDirectory"]

  if (options?.mode === "multi") properties.push("multiSelections")

  const result = await dialog.showOpenDialog({
    title: "Selecciona una carpeta",
    properties,
    filters: options?.extensions && [{ name: options.extensions.join(", "), extensions: options.extensions }]
  })

  if (result.canceled) {
    logMessage("warn", `[back] [ipc] [ipc/handlers/utilsHandlers.ts] [SELECT_FOLDER_DIALOG] Operation cancelled.`)
    return []
  }

  logMessage("info", `[back] [ipc] [ipc/handlers/utilsHandlers.ts] [SELECT_FOLDER_DIALOG] Folder selected: ${result}.`)

  return result.filePaths
})

ipcMain.handle(IPC_CHANNELS.UTILS.SAVE_MOD_LIST_FILE, async (_event, filePath: string, fileContents: ModInfoExportType[]): Promise<void> => {
  try {
    const jsonContents = JSON.parse(JSON.stringify(fileContents))
    await fse.writeJSON(filePath, jsonContents)
    return
  } catch (err) {
    logMessage("error", `[back] [ipc] [ipc/handlers/utilsHandlers.ts] [SAVE_MOD_LIST_FILE] Error saving mod list file at ${filePath}.`)
    logMessage("debug", `[back] [ipc] [ipc/handlers/utilsHandlers.ts] [SAVE_MOD_LIST_FILE] Error saving mod list file at ${filePath}: ${err}`)
    return
  }
})

ipcMain.handle(IPC_CHANNELS.UTILS.READ_MOD_LIST_FILE, async (_event, filePath: string): Promise<ModInfoExportType[] | null> => {
  try {
    const jsonContents = await fse.readJSON(filePath)
    return validateModList(jsonContents)
  } catch (err) {
    logMessage("error", `[back] [ipc] [ipc/handlers/utilsHandlers.ts] [SAVE_MOD_LIST_FILE] Error saving mod list file at ${filePath}.`)
    logMessage("debug", `[back] [ipc] [ipc/handlers/utilsHandlers.ts] [SAVE_MOD_LIST_FILE] Error saving mod list file at ${filePath}: ${err}`)
    return null
  }
})

function validateModList(modList: ModInfoExportType[]): ModInfoExportType[] {
  modList.forEach((element) => {
    if (!element.name || typeof element.name !== "string" || !element.version || typeof element.version !== "string") {
      throw new Error("Couldn't validate config file")
    }
  })
  return modList as ModInfoExportType[]
}
