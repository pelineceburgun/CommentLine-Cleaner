import * as vscode from 'vscode';
import { removeComments, detectLanguage } from './cleaner';

export function activate(context: vscode.ExtensionContext): void {
  const cmd = vscode.commands.registerCommand('commentline-cleaner.clean', async () => {
    const editor = vscode.window.activeTextEditor;
    if (!editor) {
      vscode.window.showWarningMessage('CommentLine Cleaner: No active editor.');
      return;
    }

    const doc = editor.document;
    const language = detectLanguage(doc.languageId);
    const hasSelection = !editor.selection.isEmpty;

    const range = hasSelection
      ? new vscode.Range(editor.selection.start, editor.selection.end)
      : new vscode.Range(
          doc.positionAt(0),
          doc.positionAt(doc.getText().length)
        );

    const original = doc.getText(hasSelection ? range : undefined);
    const cleaned  = removeComments(original, language);

    if (cleaned === original) {
      vscode.window.showInformationMessage('CommentLine Cleaner: No comments found.');
      return;
    }

    await editor.edit(builder => builder.replace(range, cleaned));

    const scope = hasSelection ? 'selection' : 'file';
    vscode.window.showInformationMessage(
      `CommentLine Cleaner: Comments removed from ${scope}.`
    );
  });

  context.subscriptions.push(cmd);
}

export function deactivate(): void {}
