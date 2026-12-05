/* js/ads.js — Non-Intrusive Footer Sponsor & Community Support Slot */

(function initSponsorSlot() {
  const footer = document.querySelector('.site-footer');
  if (!footer) return;

  const slot = document.createElement('div');
  slot.className = 'sponsor-banner';
  slot.style.cssText = [
    'max-width: 720px',
    'margin: 0 auto 14px',
    'padding: 10px 16px',
    'background: #f8f9fa',
    'border: 1px dashed #dadce0',
    'border-radius: 8px',
    'font-size: 12px',
    'color: #5f6368',
    'display: flex',
    'justify-content: space-between',
    'align-items: center',
    'gap: 12px',
    'flex-wrap: wrap'
  ].join(';');

  slot.innerHTML = `
    <span><strong>Keep Legal Access Free:</strong> MyLaw2Search runs 100% free with zero paywalls or tracking.</span>
    <a href="mailto:MyLaw2Search.Team@https://gmail.com" style="color:#1a73e8; font-weight:700; text-decoration:none;">
      Sponsor This Directory →
    </a>
  `;

  footer.insertBefore(slot, footer.firstChild);
})();
