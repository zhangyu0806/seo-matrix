// Base field mapping UI functions
// AI field mapping UI moved to sidepanel/ai-field-mapping-ui.js

function initFieldMapping(containerId, defaultFields, savedMapping, allowDelete) {
  const container = document.getElementById(containerId);
  container.innerHTML = '';

  for (const key in defaultFields) {
    if (!defaultFields.hasOwnProperty(key)) continue;
    const defaultConfig = defaultFields[key];
    const saved = savedMapping[key] || {};
    const name = saved.name !== undefined ? saved.name : defaultConfig.name;
    var type = saved.type !== undefined ? saved.type : defaultConfig.type;

    const row = document.createElement('div');
    row.className = 'field-row';

    const label = document.createElement('span');
    label.className = 'field-label';
    label.title = defaultConfig.desc || key;
    label.textContent = key;

    const nameInput = document.createElement('input');
    nameInput.type = 'text';
    nameInput.dataset.field = key;
    nameInput.dataset.prop = 'name';
    nameInput.value = name;
    nameInput.placeholder = '留空不同步';

    var typeSelect = document.createElement('select');
    typeSelect.dataset.field = key;
    typeSelect.dataset.prop = 'type';
    FIELD_TYPES.forEach(function(t) {
      const opt = document.createElement('option');
      opt.value = t;
      opt.textContent = t;
      if (t === type) opt.selected = true;
      typeSelect.appendChild(opt);
    });

    row.appendChild(label);
    row.appendChild(nameInput);
    row.appendChild(typeSelect);

    if (key === '豆瓣链接') {
      label.textContent = '豆瓣链接（必需）';
      nameInput.value = '豆瓣链接';
      nameInput.disabled = true;
      nameInput.placeholder = '';
      typeSelect.value = 'url';
      typeSelect.disabled = true;
      row.style.opacity = '0.65';
    }

    const spacer = document.createElement('span');
    row.appendChild(spacer);

    container.appendChild(row);
  }
}

function collectFieldMapping(containerId) {
  const mapping = {};
  document.querySelectorAll('#' + containerId + ' .field-row').forEach(function(row) {
    const nameInput = row.querySelector('input[data-prop="name"]');
    const typeSelect = row.querySelector('select[data-prop="type"]');
    if (nameInput && typeSelect) {
      mapping[nameInput.dataset.field] = {
        name: nameInput.value.trim(),
        type: typeSelect.value
      };
    }
  });
  return mapping;
}

async function saveFieldMapping(type) {
  const mapping = collectFieldMapping(type + '-mapping');
  if (type === 'book' || type === 'movie') {
    mapping['豆瓣链接'] = { name: '豆瓣链接', type: 'url' };
  }
  const key = type + 'FieldMapping';
  const obj = {};
  obj[key] = mapping;
  await chrome.storage.sync.set(obj);
  const typeNames = { book: '图书', movie: '电影', podcast: '播客' };
  showToast((typeNames[type] || type) + '字段已保存', 'success');
  console.log('Saved ' + type + ' mapping:', mapping);
}

function createAiFieldRow(key, value, type, prompt) {
  const row = document.createElement('div');
  row.className = 'ai-field-item';
  row.dataset.field = key;
  row.dataset.builtin = 'false';

  const topRow = document.createElement('div');
  topRow.className = 'ai-field-top';

  const label = document.createElement('span');
  label.className = 'field-label';
  label.textContent = key;

  const nameInput = document.createElement('input');
  nameInput.type = 'text';
  nameInput.className = 'ai-field-name';
  nameInput.dataset.prop = 'name';
  nameInput.value = value;
  nameInput.placeholder = '留空不同步';

  const fieldTypeSelect = document.createElement('select');
  fieldTypeSelect.className = 'ai-field-type';
  fieldTypeSelect.dataset.prop = 'type';
  ['text', 'select', 'multi_select', 'number', 'url'].forEach(function(t) {
    const opt = document.createElement('option');
    opt.value = t;
    opt.textContent = t;
    if (t === type) opt.selected = true;
    fieldTypeSelect.appendChild(opt);
  });

  const deleteBtn = document.createElement('button');
  deleteBtn.className = 'delete-btn';
  deleteBtn.textContent = '×';
  deleteBtn.addEventListener('click', function() { row.remove(); });

  topRow.appendChild(label);
  topRow.appendChild(nameInput);
  topRow.appendChild(fieldTypeSelect);
  topRow.appendChild(deleteBtn);

  const promptRow = document.createElement('div');
  promptRow.className = 'ai-field-prompt-row';

  const fieldPromptInput = document.createElement('input');
  fieldPromptInput.type = 'text';
  fieldPromptInput.className = 'ai-field-prompt';
  fieldPromptInput.dataset.prop = 'prompt';
  fieldPromptInput.value = prompt;
  fieldPromptInput.placeholder = '提示词：告诉 AI 如何生成这个字段';

  promptRow.appendChild(fieldPromptInput);

  row.appendChild(topRow);
  row.appendChild(promptRow);
  return row;
}
