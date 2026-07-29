const badgeEl = document.getElementById('connection-badge');
const connectBtn = document.getElementById('connect-btn');
const orgSelect = document.getElementById('organization-select');
const projectSelect = document.getElementById('project-select');
const statusEl = document.getElementById('status-message');

const selected = {
  organizationId: '',
  projectId: ''
};

function setStatus(message, kind = '') {
  statusEl.textContent = message || '';
  statusEl.classList.remove('is-error', 'is-success');
  if (kind === 'error') statusEl.classList.add('is-error');
  if (kind === 'success') statusEl.classList.add('is-success');
}

function setBadge(status, connecting = false) {
  badgeEl.classList.remove(
    'badge-offline',
    'badge-online',
    'badge-partial',
    'badge-connecting'
  );

  if (connecting) {
    badgeEl.classList.add('badge-connecting');
    badgeEl.textContent = 'Connecting…';
    return;
  }

  if (status?.connected) {
    badgeEl.classList.add('badge-online');
    badgeEl.textContent = 'Connected';
    return;
  }

  if (status?.anyConnected) {
    const n = status.connections.filter((c) => c.connected).length;
    const total = status.connections.length;
    badgeEl.classList.add('badge-partial');
    badgeEl.textContent = `${n}/${total} connected`;
    return;
  }

  badgeEl.classList.add('badge-offline');
  badgeEl.textContent = 'Offline';
}

function updateConnectButton(status, connecting = false) {
  if (connecting) {
    connectBtn.disabled = true;
    connectBtn.textContent = 'Connecting…';
    connectBtn.classList.remove('btn-ghost');
    connectBtn.classList.add('btn-primary');
    return;
  }

  connectBtn.disabled = false;
  if (status?.connected || status?.anyConnected) {
    connectBtn.textContent = 'Disconnect';
    connectBtn.classList.remove('btn-primary');
    connectBtn.classList.add('btn-ghost');
  } else {
    connectBtn.textContent = 'Connect';
    connectBtn.classList.remove('btn-ghost');
    connectBtn.classList.add('btn-primary');
  }
}

function resetProjectSelect(placeholder) {
  projectSelect.innerHTML = '';
  const opt = document.createElement('option');
  opt.value = '';
  opt.textContent = placeholder;
  projectSelect.appendChild(opt);
  projectSelect.disabled = true;
  selected.projectId = '';
}

function resetOrgSelect(placeholder) {
  orgSelect.innerHTML = '';
  const opt = document.createElement('option');
  opt.value = '';
  opt.textContent = placeholder;
  orgSelect.appendChild(opt);
  orgSelect.disabled = true;
  selected.organizationId = '';
  resetProjectSelect('Choose an organization first');
}

async function api(path, options = {}) {
  const res = await fetch(path, {
    headers: { Accept: 'application/json', ...(options.headers || {}) },
    ...options
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

async function refreshStatus({ loadOrgs = false } = {}) {
  const status = await api('/api/status');
  setBadge(status);
  updateConnectButton(status);

  if (status.loomiConnected || status.connections.some((c) => c.kind === 'loomi' && c.connected)) {
    if (loadOrgs) await loadOrganizations();
    else if (orgSelect.disabled) await loadOrganizations();
  } else {
    resetOrgSelect('Connect to load organizations');
  }

  return status;
}

async function loadOrganizations() {
  try {
    setStatus('Loading organizations…');
    const data = await api('/api/organizations');
    const orgs = data.organizations || [];

    orgSelect.innerHTML = '';
    const placeholder = document.createElement('option');
    placeholder.value = '';
    placeholder.textContent = orgs.length
      ? 'Select an organization'
      : 'No organizations available';
    orgSelect.appendChild(placeholder);

    for (const org of orgs) {
      const opt = document.createElement('option');
      opt.value = org.id;
      opt.textContent = org.region ? `${org.name} (${org.region})` : org.name;
      orgSelect.appendChild(opt);
    }

    orgSelect.disabled = orgs.length === 0;
    resetProjectSelect('Choose an organization first');

    if (data.errors?.length) {
      setStatus(
        `Loaded ${orgs.length} organization(s). Some regions reported errors.`,
        'error'
      );
    } else if (orgs.length === 0) {
      setStatus('No organizations returned for your account.', 'error');
    } else {
      setStatus('Select an organization, then a project.', 'success');
    }
  } catch (err) {
    resetOrgSelect('Connect to load organizations');
    setStatus(err.message || 'Failed to load organizations', 'error');
  }
}

async function loadProjects(organizationId) {
  if (!organizationId) {
    resetProjectSelect('Choose an organization first');
    return;
  }

  try {
    setStatus('Loading projects…');
    projectSelect.disabled = true;
    const data = await api(
      `/api/projects?organization_id=${encodeURIComponent(organizationId)}`
    );
    const projects = data.projects || [];

    projectSelect.innerHTML = '';
    const placeholder = document.createElement('option');
    placeholder.value = '';
    placeholder.textContent = projects.length
      ? 'Select a project'
      : 'No projects in this organization';
    projectSelect.appendChild(placeholder);

    for (const project of projects) {
      const opt = document.createElement('option');
      opt.value = project.id;
      const suffix = project.workspace_name ? ` — ${project.workspace_name}` : '';
      opt.textContent = `${project.name}${suffix}`;
      projectSelect.appendChild(opt);
    }

    projectSelect.disabled = projects.length === 0;
    selected.projectId = '';

    if (projects.length === 0) {
      setStatus('No projects found for this organization.', 'error');
    } else {
      setStatus('Select a project to continue.', 'success');
    }
  } catch (err) {
    resetProjectSelect('Choose an organization first');
    setStatus(err.message || 'Failed to load projects', 'error');
  }
}

async function connectFlow() {
  setBadge(null, true);
  updateConnectButton(null, true);
  setStatus('Starting MCP authorization…');

  try {
    const result = await api('/api/connect', { method: 'POST' });

    if (!result.done && result.redirectUrl) {
      setStatus(`Authorize ${result.label || 'MCP'} in your browser…`);
      window.location.href = result.redirectUrl;
      return;
    }

    setBadge(result.status);
    updateConnectButton(result.status);
    setStatus('Connected. Loading organizations…', 'success');
    await loadOrganizations();
  } catch (err) {
    const status = err.data?.status;
    if (status) {
      setBadge(status);
      updateConnectButton(status);
    } else {
      setBadge({ connected: false, anyConnected: false });
      updateConnectButton({ connected: false, anyConnected: false });
    }
    setStatus(err.message || 'Connect failed', 'error');
  }
}

async function disconnectFlow() {
  connectBtn.disabled = true;
  setStatus('Disconnecting…');
  try {
    const data = await api('/api/disconnect', { method: 'POST' });
    setBadge(data.status);
    updateConnectButton(data.status);
    resetOrgSelect('Connect to load organizations');
    setStatus('Disconnected. Tokens cleared.');
  } catch (err) {
    setStatus(err.message || 'Disconnect failed', 'error');
    await refreshStatus();
  } finally {
    connectBtn.disabled = false;
  }
}

connectBtn.addEventListener('click', async () => {
  const isDisconnect =
    connectBtn.textContent.trim().toLowerCase() === 'disconnect';
  if (isDisconnect) await disconnectFlow();
  else await connectFlow();
});

orgSelect.addEventListener('change', async () => {
  selected.organizationId = orgSelect.value;
  selected.projectId = '';
  await loadProjects(selected.organizationId);
});

projectSelect.addEventListener('change', () => {
  selected.projectId = projectSelect.value;
  if (selected.projectId) {
    const label = projectSelect.options[projectSelect.selectedIndex]?.textContent;
    setStatus(`Project selected: ${label}`, 'success');
  } else {
    setStatus('Select a project to continue.');
  }
});

async function boot() {
  const params = new URLSearchParams(window.location.search);
  const justConnected = params.get('connected') === '1';

  try {
    const status = await refreshStatus({ loadOrgs: justConnected });
    if (justConnected) {
      setStatus('All MCP connections authorized.', 'success');
      window.history.replaceState({}, '', '/');
    } else if (!status.anyConnected) {
      setStatus('Not connected. Click Connect to authorize Loomi and Glean.');
    } else if (status.connected) {
      setStatus('Select an organization, then a project.', 'success');
    } else {
      setStatus('Partial connection. Click Connect to finish authorizing.');
    }
  } catch (err) {
    setStatus(err.message || 'Unable to load status', 'error');
    setBadge({ connected: false, anyConnected: false });
    updateConnectButton({ connected: false, anyConnected: false });
  }
}

boot();
