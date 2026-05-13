const manifest = {
  manifest_version: 3,
  name: 'Image Prompt Reverse',
  description: 'Infer reusable image-generation prompts from selected images.',
  version: '0.1.0',
  action: {
    default_popup: 'src/ui/popup/index.html',
    default_title: 'Image Prompt Reverse',
  },
  background: {
    service_worker: 'assets/service-worker.js',
    type: 'module',
  },
  options_page: 'src/ui/options/index.html',
  side_panel: {
    default_path: 'src/ui/sidepanel/index.html',
  },
  commands: {
    'start-image-picker': {
      suggested_key: {
        default: 'Ctrl+Shift+Y',
        mac: 'Command+Shift+Y',
      },
      description: 'Start image picker mode',
    },
  },
  permissions: ['contextMenus', 'storage', 'activeTab', 'scripting', 'sidePanel'],
  host_permissions: [],
  optional_host_permissions: ['https://*/*', 'http://*/*'],
}

export default manifest
