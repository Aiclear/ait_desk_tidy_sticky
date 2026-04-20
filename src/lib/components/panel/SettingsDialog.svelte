<script>
  import { invoke } from "@tauri-apps/api/core";
  import { openUrl } from "@tauri-apps/plugin-opener";
  import FeedbackQrCard from "$lib/components/common/FeedbackQrCard.svelte";
  import ShortcutSettingsSection from "$lib/components/common/ShortcutSettingsSection.svelte";

  let {
    strings,
    showSettings = $bindable(),
    isAutostartEnabled,
    showPanelOnStartup = $bindable(),
    shortcutSettings,
    shortcutSettingsSaving = false,
    toggleAutostart,
    savePrefs,
    onSaveShortcutSettings = async () => {},
    onDataChanged = async () => {},
  } = $props();

  let showImportConfirm = $state(false);
  let importPreview = $state(null);
  let replaceExisting = $state(false);
  let importJsonData = $state("");

  /** @type {HTMLInputElement | null} */
  let importFileInput = $state(null);

  async function openGithubRepo() {
    try {
      await openUrl("https://github.com/sqmw/desk_tidy_sticky");
    } catch (error) {
      console.error("open github repo failed", error);
    }
  }

  async function handleExport() {
    try {
      const jsonData = await invoke("export_notes");
      const blob = new Blob([jsonData], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const timestamp = new Date().toISOString().slice(0, 10);
      const fileName = `${strings.exportFileName || "desk-tidy-sticky-backup"}-${timestamp}.json`;

      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      alert(strings.dataExportSuccess || "Data exported successfully");
    } catch (error) {
      console.error("export failed", error);
      alert(strings.dataExportFailed || "Export failed: " + (error?.message || String(error)));
    }
  }

  function handleImportClick() {
    importFileInput?.click();
  }

  /** @param {Event} event */
  async function handleImportFileSelect(event) {
    const input = /** @type {HTMLInputElement} */ (event.currentTarget);
    const file = input.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const preview = await invoke("preview_import_notes", { jsonData: text });
      importJsonData = text;
      importPreview = preview;
      replaceExisting = false;
      showImportConfirm = true;
    } catch (error) {
      console.error("import preview failed", error);
      alert(strings.dataImportInvalid || "Invalid data format");
    } finally {
      input.value = "";
    }
  }

  async function handleConfirmImport() {
    if (!importPreview) return;

    try {
      const count = await invoke("import_notes", {
        jsonData: importJsonData,
        replaceExisting,
      });
      showImportConfirm = false;
      importPreview = null;
      importJsonData = "";
      await onDataChanged();
      alert(strings.dataImportSuccess || "Data imported successfully");
    } catch (error) {
      console.error("import failed", error);
      alert(strings.dataImportFailed || "Import failed");
    }
  }

  function handleCancelImport() {
    showImportConfirm = false;
    importPreview = null;
    importJsonData = "";
  }
</script>

{#if showSettings}
  <!-- svelte-ignore a11y_click_events_have_key_events a11y_no_static_element_interactions -->
  <div
    class="dialog-backdrop"
    role="button"
    tabindex="-1"
    onclick={() => (showSettings = false)}
  >
    <!-- svelte-ignore a11y_click_events_have_key_events a11y_no_static_element_interactions -->
    <div class="dialog settings-dialog" role="dialog" tabindex="-1" onclick={(e) => e.stopPropagation()}>
      <div class="dialog-header">
        <div class="dialog-title-group">
          <h3>{strings.settingsTitle}</h3>
          <span class="version-badge">{strings.version}</span>
        </div>
        <button
          type="button"
          class="github-link"
          title={strings.starOnGithub}
          onclick={openGithubRepo}
        >
          <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor">
            <path
              d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"
            />
          </svg>
          <span>Star</span>
        </button>
      </div>

      <div class="settings-content">
        <div class="settings-section">
          <h4>{strings.general}</h4>
          <label class="setting-item">
            <span class="setting-label">{strings.autoStart}</span>
            <div class="toggle-switch">
              <input
                type="checkbox"
                checked={isAutostartEnabled}
                onchange={(e) =>
                  toggleAutostart(
                    /** @type {HTMLInputElement} */ (e.target).checked,
                  )}
              />
              <span class="slider"></span>
            </div>
          </label>

          <label class="setting-item">
            <span class="setting-label">{strings.showPanelOnStartup}</span>
            <div class="toggle-switch">
              <input
                type="checkbox"
                checked={showPanelOnStartup}
                onchange={(e) => {
                  const checked = /** @type {HTMLInputElement} */ (e.target).checked;
                  showPanelOnStartup = checked;
                  savePrefs({ showPanelOnStartup: checked });
                }}
              />
              <span class="slider"></span>
            </div>
          </label>
        </div>

        <div class="settings-section">
          <h4>{strings.shortcuts}</h4>
          <ShortcutSettingsSection
            {strings}
            {shortcutSettings}
            saving={shortcutSettingsSaving}
            onSave={onSaveShortcutSettings}
          />
        </div>

        <div class="settings-section">
          <h4>{strings.dataExport || "Data"}</h4>
          <div class="data-actions">
            <button type="button" class="action-btn export-btn" onclick={handleExport}>
              <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
                <path d="M5 20h14v-2H5v2zM19 9h-4V3H9v6H5l7 7 7-7z" />
              </svg>
              {strings.dataExport || "Export Data"}
            </button>
            <button type="button" class="action-btn import-btn" onclick={handleImportClick}>
              <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
                <path d="M5 20h14v-2H5v2zM12 4l-7 7h4v6h6v-6h4l-7-7z" />
              </svg>
              {strings.dataImport || "Import Data"}
            </button>
          </div>
        </div>

        <div class="settings-section">
          <FeedbackQrCard {strings} variant="compact" />
        </div>
      </div>

      <div class="dialog-footer">
        <button type="button" class="primary block-btn" onclick={() => (showSettings = false)}>
          {strings.close}
        </button>
      </div>
    </div>
  </div>

  <input
    type="file"
    accept=".json"
    bind:this={importFileInput}
    onchange={handleImportFileSelect}
    style="display: none;"
  />
{/if}

{#if showImportConfirm && importPreview}
  <div
    class="dialog-backdrop"
    role="button"
    tabindex="-1"
    onclick={handleCancelImport}
  >
    <div class="dialog import-confirm-dialog" role="dialog" tabindex="-1" onclick={(e) => e.stopPropagation()}>
      <div class="dialog-header">
        <h3>{strings.importConfirmTitle || "Confirm Import"}</h3>
      </div>
      <div class="import-content">
        <p class="import-message">
          {strings.importConfirmMessage?.replace("{total}", importPreview.totalCount)?.replace("{new}", importPreview.newCount)?.replace("{existing}", importPreview.existingCount) ||
            `This will import ${importPreview.totalCount} notes. ${importPreview.newCount} are new, ${importPreview.existingCount} already exist.`}
        </p>

        <div class="import-options">
          <label class="import-option">
            <input
              type="radio"
              name="importMode"
              checked={!replaceExisting}
              onchange={() => (replaceExisting = false)}
            />
            <span class="option-label">
              {strings.importMergeOption || "Merge with existing data (update duplicates)"}
            </span>
          </label>
          <label class="import-option">
            <input
              type="radio"
              name="importMode"
              checked={replaceExisting}
              onchange={() => (replaceExisting = true)}
            />
            <span class="option-label">
              {strings.importReplaceOption || "Replace existing data"}
            </span>
          </label>
        </div>

        {#if importPreview.sampleTags?.length > 0}
          <div class="sample-tags">
            <span class="tags-label">{strings.tags || "Tags"}:</span>
            <div class="tags-list">
              {#each importPreview.sampleTags as tag}
                <span class="tag-item">#{tag}</span>
              {/each}
            </div>
          </div>
        {/if}
      </div>
      <div class="dialog-footer">
        <button type="button" class="secondary-btn" onclick={handleCancelImport}>
          {strings.importCancel || "Cancel"}
        </button>
        <button type="button" class="primary" onclick={handleConfirmImport}>
          {strings.importConfirm || "Import"}
        </button>
      </div>
    </div>
  </div>
{/if}

<style>
  .dialog-backdrop {
    position: fixed;
    inset: 0;
    background: rgba(0, 0, 0, 0.4);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 1000;
  }

  .dialog {
    background: #fff;
    border-radius: 12px;
    padding: 20px;
    min-width: 320px;
    box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
  }

  .settings-dialog {
    width: 380px;
    padding: 0;
    overflow: hidden;
  }

  .dialog-header {
    padding: 20px 24px;
    border-bottom: 1px solid var(--divider);
    display: flex;
    justify-content: space-between;
    align-items: center;
    background: #fafafa;
  }

  .dialog-title-group h3 {
    margin: 0;
    font-size: 18px;
    color: var(--neutral);
    margin-bottom: 4px;
  }

  .version-badge {
    font-size: 11px;
    color: #888;
    background: #eee;
    padding: 2px 6px;
    border-radius: 4px;
  }

  .github-link {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 13px;
    color: var(--neutral);
    background: #fff;
    border: 1px solid #dcdfe6;
    padding: 6px 12px;
    border-radius: 20px;
    transition: all 0.2s;
    cursor: pointer;
  }

  .github-link:hover {
    border-color: #333;
    background: #333;
    color: #fff;
  }

  .settings-content {
    padding: 24px;
    max-height: 400px;
    overflow-y: auto;
  }

  .settings-section {
    margin-bottom: 24px;
  }

  .settings-section:last-child {
    margin-bottom: 0;
  }

  .settings-section h4 {
    margin: 0 0 12px;
    font-size: 12px;
    text-transform: uppercase;
    color: #999;
    letter-spacing: 0.5px;
  }

  .setting-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 12px;
    cursor: pointer;
    user-select: none;
  }

  .setting-label {
    font-size: 14px;
    color: var(--neutral);
  }

  .dialog-footer {
    padding: 16px 24px;
    border-top: 1px solid var(--divider);
    background: #fafafa;
    display: flex;
    justify-content: flex-end;
  }

  .block-btn {
    width: 100%;
    justify-content: center;
  }

  .toggle-switch {
    position: relative;
    display: inline-block;
    width: 36px;
    height: 20px;
    flex-shrink: 0;
  }

  .toggle-switch input {
    opacity: 0;
    width: 0;
    height: 0;
  }

  .slider {
    position: absolute;
    cursor: pointer;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background-color: #dcdfe6;
    transition: 0.3s;
    border-radius: 20px;
  }

  .slider:before {
    position: absolute;
    content: "";
    height: 16px;
    width: 16px;
    left: 2px;
    bottom: 2px;
    background-color: white;
    transition: 0.3s;
    border-radius: 50%;
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.1);
  }

  input:checked + .slider {
    background-color: var(--primary);
  }

  input:checked + .slider:before {
    transform: translateX(16px);
  }

  .dialog-footer button.primary {
    padding: 8px 16px;
    border-radius: 8px;
    border: 1px solid var(--primary);
    cursor: pointer;
    font-size: 14px;
    background: var(--primary);
    color: #fff;
  }

  .data-actions {
    display: flex;
    gap: 12px;
    flex-wrap: wrap;
  }

  .action-btn {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 8px 16px;
    border-radius: 8px;
    border: 1px solid var(--divider, #dcdfe6);
    background: #fff;
    color: var(--neutral, #303133);
    font-size: 13px;
    cursor: pointer;
    transition: all 0.2s;
  }

  .action-btn:hover {
    border-color: var(--primary);
    background: color-mix(in srgb, var(--primary) 8%, #fff);
  }

  .export-btn:hover {
    color: #15803d;
    border-color: #15803d;
    background: #f0fdf4;
  }

  .import-btn:hover {
    color: var(--primary);
  }

  .import-confirm-dialog {
    width: 420px;
    padding: 0;
    overflow: hidden;
  }

  .import-confirm-dialog .dialog-header {
    padding: 16px 20px;
    border-bottom: 1px solid var(--divider, #e4e7ed);
  }

  .import-confirm-dialog .dialog-header h3 {
    margin: 0;
    font-size: 16px;
    color: var(--neutral, #303133);
  }

  .import-content {
    padding: 20px;
  }

  .import-message {
    margin: 0 0 16px;
    font-size: 14px;
    line-height: 1.6;
    color: var(--neutral, #303133);
  }

  .import-options {
    display: flex;
    flex-direction: column;
    gap: 12px;
    margin-bottom: 16px;
  }

  .import-option {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    cursor: pointer;
    font-size: 13px;
    color: var(--neutral, #303133);
  }

  .import-option input[type="radio"] {
    margin-top: 2px;
    flex-shrink: 0;
  }

  .option-label {
    line-height: 1.5;
  }

  .sample-tags {
    padding: 12px;
    background: #f5f7fa;
    border-radius: 8px;
  }

  .tags-label {
    display: block;
    font-size: 12px;
    color: #909399;
    margin-bottom: 8px;
  }

  .tags-list {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  .tag-item {
    font-size: 12px;
    padding: 2px 8px;
    background: #e4e7ed;
    color: #606266;
    border-radius: 4px;
  }

  .secondary-btn {
    padding: 8px 16px;
    border-radius: 8px;
    border: 1px solid var(--divider, #dcdfe6);
    background: #fff;
    color: var(--neutral, #303133);
    font-size: 14px;
    cursor: pointer;
    transition: all 0.2s;
  }

  .secondary-btn:hover {
    border-color: #909399;
  }

  .import-confirm-dialog .dialog-footer {
    display: flex;
    gap: 12px;
    justify-content: flex-end;
  }

  .import-confirm-dialog .dialog-footer button {
    min-width: 80px;
  }
</style>
