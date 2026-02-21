// AI field mapping UI functions
// Extracted from sidepanel/field-mapping-ui.js

function initAiFieldMapping(containerId, defaultFields, savedMapping) {
  const container = document.getElementById(containerId);
  container.innerHTML = '';

  const allFields = {};
  for (var k in defaultFields) {
    if (defaultFields.hasOwnProperty(k)) allFields[k] = defaultFields[k];
  }
  for (var k in savedMapping) {
    if (savedMapping.hasOwnProperty(k) && !allFields.hasOwnProperty(k)) {
      allFields[k] = Object.assign({}, savedMapping[k], { builtin: false });
    }
  }

  for (const key in allFields) {
    if (!allFields.hasOwnProperty(key)) continue;
    const defaultConfig = allFields[key];
    const saved = savedMapping[key] || {};
    const name = saved.name !== undefined ? saved.name : defaultConfig.name;
    var type = saved.type !== undefined ? saved.type : defaultConfig.type;
    const prompt = saved.prompt !== undefined ? saved.prompt : (defaultConfig.prompt || '');
    const isBuiltin = defaultConfig.builtin === true;

    const row = document.createElement('div');
    row.className = 'ai-field-item';
    row.dataset.field = key;
    row.dataset.builtin = isBuiltin ? 'true' : 'false';

    const topRow = document.createElement('div');
    topRow.className = 'ai-field-top';

    const label = document.createElement('span');
    label.className = 'field-label';
    label.textContent = key;

    const nameInput = document.createElement('input');
    nameInput.type = 'text';
    nameInput.className = 'ai-field-name';
    nameInput.dataset.prop = 'name';
    nameInput.value = name;
    nameInput.placeholder = '留空不同步';

    var typeSelect = document.createElement('select');
    typeSelect.className = 'ai-field-type';
    typeSelect.dataset.prop = 'type';
    ['text', 'select', 'multi_select', 'number', 'url'].forEach(function(t) {
      const opt = document.createElement('option');
      opt.value = t;
      opt.textContent = t;
      if (t === type) opt.selected = true;
      typeSelect.appendChild(opt);
    });

    topRow.appendChild(label);
    topRow.appendChild(nameInput);
    topRow.appendChild(typeSelect);

    if (!isBuiltin) {
      const deleteBtn = document.createElement('button');
      deleteBtn.className = 'delete-btn';
      deleteBtn.textContent = '×';
      deleteBtn.addEventListener('click', function(r) { return function() { r.remove(); }; }(row));
      topRow.appendChild(deleteBtn);
    } else {
      const spacer = document.createElement('span');
      spacer.style.width = '30px';
      topRow.appendChild(spacer);
    }

    const promptRow = document.createElement('div');
    promptRow.className = 'ai-field-prompt-row';

    const promptInput = document.createElement('input');
    promptInput.type = 'text';
    promptInput.className = 'ai-field-prompt';
    promptInput.dataset.prop = 'prompt';
    promptInput.value = prompt;
    promptInput.placeholder = '提示词：告诉 AI 如何生成这个字段';
    if (isBuiltin) {
      promptInput.disabled = true;
    }

    promptRow.appendChild(promptInput);

    row.appendChild(topRow);
    row.appendChild(promptRow);
    container.appendChild(row);
  }
}

function addCustomAiField() {
  const keyInput = document.getElementById('new-ai-field-key');
  const valueInput = document.getElementById('new-ai-field-value');
  const typeSelect = document.getElementById('new-ai-field-type');
  const promptInput = document.getElementById('new-ai-field-prompt');
  const container = document.getElementById('ai-mapping');

  const key = keyInput.value.trim();
  const value = valueInput.value.trim() || key;
  const type = typeSelect.value;
  const prompt = promptInput.value.trim();

  if (!key) {
    showToast('请输入字段名', 'error');
    return;
  }

  if (!prompt) {
    showToast('请输入提示词', 'error');
    return;
  }

  if (container.querySelector('[data-field="' + key + '"]')) {
    showToast('该字段已存在', 'error');
    return;
  }

  const row = createAiFieldRow(key, value, type, prompt);
  container.appendChild(row);

  keyInput.value = '';
  valueInput.value = '';
  promptInput.value = '';
  showToast('已添加: ' + key, 'success');
}

function addCustomPodcastAiField() {
  const keyInput = document.getElementById('new-podcast-ai-field-key');
  const valueInput = document.getElementById('new-podcast-ai-field-value');
  const typeSelect = document.getElementById('new-podcast-ai-field-type');
  const promptInput = document.getElementById('new-podcast-ai-field-prompt');
  const container = document.getElementById('podcast-ai-mapping');

  const key = keyInput.value.trim();
  const value = valueInput.value.trim() || key;
  const type = typeSelect.value;
  const prompt = promptInput.value.trim();

  if (!key) {
    showToast('请输入字段名', 'error');
    return;
  }

  if (!prompt) {
    showToast('请输入提示词', 'error');
    return;
  }

  if (container.querySelector('[data-field="' + key + '"]')) {
    showToast('该字段已存在', 'error');
    return;
  }

  const row = createAiFieldRow(key, value, type, prompt);
  container.appendChild(row);

  keyInput.value = '';
  valueInput.value = '';
  promptInput.value = '';
  showToast('已添加: ' + key, 'success');
}

function addCustomMovieAiField() {
  const keyInput = document.getElementById('new-movie-ai-field-key');
  const valueInput = document.getElementById('new-movie-ai-field-value');
  const typeSelect = document.getElementById('new-movie-ai-field-type');
  const promptInput = document.getElementById('new-movie-ai-field-prompt');
  const container = document.getElementById('movie-ai-mapping');

  const key = keyInput.value.trim();
  const value = valueInput.value.trim() || key;
  const type = typeSelect.value;
  const prompt = promptInput.value.trim();

  if (!key) { showToast('请输入字段名', 'error'); return; }
  if (!prompt) { showToast('请输入提示词', 'error'); return; }
  if (container.querySelector('[data-field="' + key + '"]')) { showToast('该字段已存在', 'error'); return; }

  const row = createAiFieldRow(key, value, type, prompt);
  container.appendChild(row);

  keyInput.value = '';
  valueInput.value = '';
  promptInput.value = '';
  showToast('已添加: ' + key, 'success');
}

function addCustomMusicAiField() {
  const keyInput = document.getElementById('new-music-ai-field-key');
  const valueInput = document.getElementById('new-music-ai-field-value');
  const typeSelect = document.getElementById('new-music-ai-field-type');
  const promptInput = document.getElementById('new-music-ai-field-prompt');
  const container = document.getElementById('music-ai-mapping');

  const key = keyInput.value.trim();
  const value = valueInput.value.trim() || key;
  const type = typeSelect.value;
  const prompt = promptInput.value.trim();

  if (!key) { showToast('请输入字段名', 'error'); return; }
  if (!prompt) { showToast('请输入提示词', 'error'); return; }
  if (container.querySelector('[data-field="' + key + '"]')) { showToast('该字段已存在', 'error'); return; }

  const row = createAiFieldRow(key, value, type, prompt);
  container.appendChild(row);

  keyInput.value = '';
  valueInput.value = '';
  promptInput.value = '';
  showToast('已添加: ' + key, 'success');
}

async function saveAiFieldMapping() {
  const mapping = {};

  document.querySelectorAll('#ai-mapping .ai-field-item').forEach(function(item) {
    const key = item.dataset.field;
    const nameInput = item.querySelector('.ai-field-name');
    const typeSelect = item.querySelector('.ai-field-type');
    const promptInput = item.querySelector('.ai-field-prompt');

    if (key && nameInput && typeSelect) {
      mapping[key] = {
        name: nameInput.value.trim(),
        type: typeSelect.value,
        prompt: promptInput ? promptInput.value.trim() : ''
      };
    }
  });

  await chrome.storage.sync.set({ aiFieldMapping: mapping });

  showToast('AI 配置已保存', 'success');
  console.log('Saved AI mapping:', mapping);
}

async function savePodcastAiFieldMapping() {
  const mapping = {};

  document.querySelectorAll('#podcast-ai-mapping .ai-field-item').forEach(function(item) {
    const key = item.dataset.field;
    const nameInput = item.querySelector('.ai-field-name');
    const typeSelect = item.querySelector('.ai-field-type');
    const promptInput = item.querySelector('.ai-field-prompt');

    if (key && nameInput && typeSelect) {
      mapping[key] = {
        name: nameInput.value.trim(),
        type: typeSelect.value,
        prompt: promptInput ? promptInput.value.trim() : ''
      };
    }
  });

  await chrome.storage.sync.set({ podcastAiFieldMapping: mapping });

  showToast('播客 AI 配置已保存', 'success');
  console.log('Saved podcast AI mapping:', mapping);
}

async function saveMovieAiFieldMapping() {
  const mapping = {};
  document.querySelectorAll('#movie-ai-mapping .ai-field-item').forEach(function(item) {
    const key = item.dataset.field;
    const nameInput = item.querySelector('.ai-field-name');
    const typeSelect = item.querySelector('.ai-field-type');
    const promptInput = item.querySelector('.ai-field-prompt');
    if (key && nameInput && typeSelect) {
      mapping[key] = {
        name: nameInput.value.trim(),
        type: typeSelect.value,
        prompt: promptInput ? promptInput.value.trim() : ''
      };
    }
  });
  await chrome.storage.sync.set({ movieAiFieldMapping: mapping });
  showToast('电影 AI 配置已保存', 'success');
}

async function saveMusicAiFieldMapping() {
  const mapping = {};
  document.querySelectorAll('#music-ai-mapping .ai-field-item').forEach(function(item) {
    const key = item.dataset.field;
    const nameInput = item.querySelector('.ai-field-name');
    const typeSelect = item.querySelector('.ai-field-type');
    const promptInput = item.querySelector('.ai-field-prompt');
    if (key && nameInput && typeSelect) {
      mapping[key] = {
        name: nameInput.value.trim(),
        type: typeSelect.value,
        prompt: promptInput ? promptInput.value.trim() : ''
      };
    }
  });
  await chrome.storage.sync.set({ musicAiFieldMapping: mapping });
  showToast('音乐 AI 配置已保存', 'success');
}
