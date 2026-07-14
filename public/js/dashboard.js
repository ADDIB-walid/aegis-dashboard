/**
 * Client-side JavaScript for the Aegis dashboard.
 * Handles dynamic infraction loading and form interactions.
 */

document.addEventListener('DOMContentLoaded', () => {
  // ── Load infractions via AJAX ─────────────────
  const infractionsContainer = document.getElementById('infractions-container');
  if (infractionsContainer) {
    const guildId = infractionsContainer.dataset.guildId;
    loadInfractions(guildId, infractionsContainer);
  }

  // ── Auto-dismiss save alert ───────────────────
  const saveAlert = document.getElementById('save-alert');
  if (saveAlert) {
    setTimeout(() => {
      saveAlert.style.opacity = '0';
      saveAlert.style.transform = 'translateY(-8px)';
      saveAlert.style.transition = 'all 0.3s ease';
      setTimeout(() => saveAlert.remove(), 300);
    }, 4000);
  }
});

/**
 * Fetch and render infractions for a guild.
 */
async function loadInfractions(guildId, container) {
  try {
    const res = await fetch(`/api/guilds/${guildId}/infractions`);
    const json = await res.json();

    if (!json.success || json.data.length === 0) {
      container.innerHTML = '<p class="text-muted">No infractions recorded yet.</p>';
      return;
    }

    const rows = json.data.map((inf) => {
      const date = new Date(inf.createdAt).toLocaleDateString('en-US', {
        year: 'numeric', month: 'short', day: 'numeric',
        hour: '2-digit', minute: '2-digit',
      });

      return `
        <tr>
          <td><span class="infraction-type type-${inf.type}">${inf.type}</span></td>
          <td>${inf.targetUserId}</td>
          <td>${inf.moderatorId}</td>
          <td>${escapeHtml(inf.reason)}</td>
          <td>${date}</td>
        </tr>
      `;
    }).join('');

    container.innerHTML = `
      <table class="infraction-table">
        <thead>
          <tr>
            <th>Type</th>
            <th>Target</th>
            <th>Moderator</th>
            <th>Reason</th>
            <th>Date</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    `;
  } catch (err) {
    console.error('Failed to load infractions:', err);
    container.innerHTML = '<p class="text-muted">Failed to load infractions.</p>';
  }
}

/**
 * Escape HTML to prevent XSS.
 */
function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str || '';
  return div.innerHTML;
}
