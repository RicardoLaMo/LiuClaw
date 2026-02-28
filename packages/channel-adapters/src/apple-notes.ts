import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

export interface AppleNote {
  id: string;
  title: string;
  body: string;
}

export function extractSessionIdFromTitle(title: string, noteId: string): string {
  const trimmed = title.trim();
  const delimiter = trimmed.indexOf(":");

  if (delimiter > 0) {
    return trimmed.slice(0, delimiter).trim();
  }

  return noteId;
}

export function buildProcessedMarker(runId: string): string {
  return `[liuclaw:processed:${runId}]`;
}

export function hasProcessedMarker(body: string): boolean {
  return /\[liuclaw:processed:[^\]]+\]/.test(body);
}

export function stripNoteFormatting(body: string): string {
  return body
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/\[liuclaw:processed:[^\]]+\]/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n\s+/g, "\n")
    .trim();
}

async function runOsa(script: string): Promise<string> {
  if (process.platform !== "darwin") {
    throw new Error("Apple Notes channel is only supported on macOS");
  }

  const { stdout } = await execFileAsync("osascript", ["-l", "JavaScript", "-e", script], {
    maxBuffer: 5 * 1024 * 1024
  });

  return stdout.trim();
}

function jxaFolderHelpers(): string {
  return `
function toArray(collection) {
  var out = [];
  for (var i = 0; i < collection.length; i++) {
    out.push(collection[i]);
  }
  return out;
}

function findDirectChildFolder(container, name) {
  var folders = toArray(container.folders());
  for (var i = 0; i < folders.length; i++) {
    if (String(folders[i].name()) === name) {
      return folders[i];
    }
  }
  return null;
}

function resolveFolderFromContainer(container, parts) {
  var current = container;
  for (var i = 0; i < parts.length; i++) {
    current = findDirectChildFolder(current, parts[i]);
    if (!current) {
      return null;
    }
  }
  return current;
}

function findFolderByPath(notesApp, folderPath) {
  var parts = folderPath.split('/').filter(function(x) { return x.length > 0; });
  var accounts = toArray(notesApp.accounts());
  for (var i = 0; i < accounts.length; i++) {
    var found = resolveFolderFromContainer(accounts[i], parts);
    if (found) {
      return found;
    }
  }
  return null;
}

function findNoteById(notesApp, noteId) {
  var accounts = toArray(notesApp.accounts());
  for (var i = 0; i < accounts.length; i++) {
    var stack = toArray(accounts[i].folders());
    while (stack.length > 0) {
      var folder = stack.pop();
      var notes = toArray(folder.notes());
      for (var j = 0; j < notes.length; j++) {
        if (String(notes[j].id()) === noteId) {
          return notes[j];
        }
      }

      var nested = toArray(folder.folders());
      for (var k = 0; k < nested.length; k++) {
        stack.push(nested[k]);
      }
    }
  }
  return null;
}
`;
}

export class AppleNotesAdapter {
  public async listInboxNotes(folderPath: string): Promise<AppleNote[]> {
    const script = `
(function() {
  var notesApp = Application('Notes');
  ${jxaFolderHelpers()}

  var folder = findFolderByPath(notesApp, ${JSON.stringify(folderPath)});
  if (!folder) {
    console.log('[]');
    return;
  }

  var notes = toArray(folder.notes());
  var payload = notes.map(function(note) {
    return {
      id: String(note.id()),
      title: String(note.name()),
      body: String(note.body())
    };
  });

  console.log(JSON.stringify(payload));
})();
`;

    const raw = await runOsa(script);
    if (!raw) {
      return [];
    }

    const parsed = JSON.parse(raw) as AppleNote[];
    return parsed;
  }

  public async markProcessed(noteId: string, runId: string): Promise<void> {
    const marker = buildProcessedMarker(runId);
    const script = `
(function() {
  var notesApp = Application('Notes');
  ${jxaFolderHelpers()}

  var note = findNoteById(notesApp, ${JSON.stringify(noteId)});
  if (!note) {
    throw new Error('Note not found: ' + ${JSON.stringify(noteId)});
  }

  var existing = String(note.body());
  if (existing.indexOf(${JSON.stringify(marker)}) === -1) {
    note.body = existing + '<br>' + ${JSON.stringify(marker)};
  }
  console.log('ok');
})();
`;

    await runOsa(script);
  }

  public async writeOutboxNote(
    folderPath: string,
    title: string,
    body: string
  ): Promise<void> {
    const script = `
(function() {
  var notesApp = Application('Notes');
  ${jxaFolderHelpers()}

  var folder = findFolderByPath(notesApp, ${JSON.stringify(folderPath)});
  if (!folder) {
    throw new Error('Folder not found: ' + ${JSON.stringify(folderPath)});
  }

  var note = notesApp.Note({name: ${JSON.stringify(title)}, body: ${JSON.stringify(body)}});
  folder.notes.push(note);
  console.log('ok');
})();
`;

    await runOsa(script);
  }
}
