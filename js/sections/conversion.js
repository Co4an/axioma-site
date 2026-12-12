(function (global) {
  'use strict';

  var Axioma = global.Axioma = global.Axioma || {};

  Axioma.initConversion = function initConversion() {
    var revEl = document.getElementById('ef-rev');
    var staffEl = document.getElementById('ef-staff');
    var sysEl = document.getElementById('ef-sys');

    function updateEfRoi() {
      if (!revEl || !staffEl || !sysEl) return;
      var rev = Number(revEl.value);
      var staff = Number(staffEl.value);
      var sys = Number(sysEl.value);

      document.getElementById('ef-rev-val').textContent = rev.toFixed(1).replace('.', ',') + ' млрд ₽/год';
      document.getElementById('ef-staff-val').textContent = staff + ' специалистов';
      document.getElementById('ef-sys-val').textContent = sys + (sys === 1 ? ' система' : (sys < 5 ? ' системы' : ' систем'));

      var oos = rev * 18.0;
      var labor = staff * 1.08;
      var risk = sys * 1.15;
      var total = oos + labor + risk;
      var roiPct = Math.round(Math.min(400, Math.max(150, 145 + total * 2.1)));
      var payback = Math.max(2.1, Math.min(6.5, (12 / (roiPct / 100)) + 1.1));

      document.getElementById('ef-total-out').textContent = '+' + total.toFixed(1).replace('.', ',') + ' млн ₽/год';
      document.getElementById('ef-oos-out').textContent = oos.toFixed(1).replace('.', ',') + ' млн ₽';
      document.getElementById('ef-labor-out').textContent = labor.toFixed(1).replace('.', ',') + ' млн ₽';
      document.getElementById('ef-risk-out').textContent = risk.toFixed(1).replace('.', ',') + ' млн ₽';
      document.getElementById('ef-payback-out').textContent = roiPct + '% · ' + payback.toFixed(1).replace('.', ',') + ' мес.';
    }

    [revEl, staffEl, sysEl].forEach(function (el) {
      if (el) el.addEventListener('input', updateEfRoi);
    });
    updateEfRoi();

    document.querySelectorAll('.acc-head').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var item = btn.closest('.acc-item');
        var willOpen = !item.classList.contains('is-open');
        item.classList.toggle('is-open', willOpen);
        btn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
        var icon = btn.querySelector('.circle-btn');
        if (icon) icon.textContent = willOpen ? '−' : '+';
      });
    });

    var efForm = document.getElementById('ef-contact-form');
    var efStatus = document.getElementById('e-form-status');
    if (efForm && efStatus) {
      efForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var nameVal = document.getElementById('e-name').value.trim();
        var contactVal = document.getElementById('e-contact').value.trim();
        var pdnOk = document.getElementById('e-consent-pdn').checked;

        efStatus.style.display = 'block';
        if (!nameVal || !contactVal) {
          efStatus.style.color = '#B91C1C';
          efStatus.textContent = 'Укажите имя руководителя и контакт для связи.';
          return;
        }
        if (!pdnOk) {
          efStatus.style.color = '#B91C1C';
          efStatus.textContent = 'Необходимо подтвердить согласие на обработку персональных данных по 152-ФЗ.';
          return;
        }
        efStatus.style.color = '#047857';
        efStatus.textContent = 'Запрос принят. Руководитель проектного офиса свяжется в течение 2 рабочих часов.';
        efForm.reset();
        document.getElementById('e-consent-pdn').checked = true;
      });
    }
  };
})(window);
