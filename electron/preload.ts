import { contextBridge, ipcRenderer } from 'electron';

export interface PlayzBridge {
  window: {
    minimize: () => Promise<void>;
    maximize: () => Promise<boolean>;
    isMaximized: () => Promise<boolean>;
    close: () => Promise<void>;
    onMaximizedChange: (cb: (maximized: boolean) => void) => () => void;
  };
  net: {
    fetchText: (
      url: string,
      userAgent?: string
    ) => Promise<{ ok: boolean; status: number; text: string; error?: string }>;
  };
  file: {
    openM3U: () => Promise<{ filePath: string; name: string; content: string } | null>;
  };
  store: {
    load: () => Promise<unknown>;
    save: (data: unknown) => Promise<boolean>;
  };
}

const api: PlayzBridge = {
  window: {
    minimize: () => ipcRenderer.invoke('window:minimize'),
    maximize: () => ipcRenderer.invoke('window:maximize'),
    isMaximized: () => ipcRenderer.invoke('window:isMaximized'),
    close: () => ipcRenderer.invoke('window:close'),
    onMaximizedChange: (cb) => {
      const listener = (_event: Electron.IpcRendererEvent, maximized: boolean) => cb(maximized);
      ipcRenderer.on('window:maximized-changed', listener);
      return () => ipcRenderer.removeListener('window:maximized-changed', listener);
    }
  },
  net: {
    fetchText: (url, userAgent) => ipcRenderer.invoke('net:fetchText', url, userAgent)
  },
  file: {
    openM3U: () => ipcRenderer.invoke('file:openM3U')
  },
  store: {
    load: () => ipcRenderer.invoke('store:load'),
    save: (data) => ipcRenderer.invoke('store:save', data)
  }
};

contextBridge.exposeInMainWorld('playz', api);
