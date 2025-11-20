document.addEventListener('DOMContentLoaded', () => {
  const authForm = document.getElementById('adminAuth');
  const dash = document.getElementById('dashboard');
  const ordersTable = document.getElementById('ordersTable');
  const reviewsList = document.getElementById('reviewsList');

  // demo password — change in production and secure server-side!
  const ADMIN_PASS = 'admin123';

  function renderOrders(){
    const orders = Store.getOrders();
    if(orders.length===0){ ordersTable.innerHTML = '<p class="small">No orders.</p>'; return; }
    ordersTable.innerHTML = '';
    orders.forEach(o => {
      const el = document.createElement('div'); el.className = 'panel';
      el.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center">
          <div><strong>${o.number}</strong> <div class="small">${o.email || '—'} • ${new Date(o.createdAt).toLocaleString()}</div></div>
          <div class="small">Status: <strong>${o.status}</strong></div>
        </div>
        <div style="margin-top:8px">${o.items.map(it=> `<div class="small">${it.qty}× ${it.title || it.id}</div>`).join('')}</div>
      `;
      const btn = document.createElement('button'); btn.className='btn'; btn.textContent='Mark shipped';
      btn.addEventListener('click', ()=>{
        try{ Store.updateOrderStatus(o.id, 'shipped'); renderOrders(); }catch(e){ alert(e.message); }
      });
      el.appendChild(btn);
      ordersTable.appendChild(el);
    });
  }

  function renderReviews(){
    const revs = Store.getReviews();
    if(revs.length===0){ reviewsList.innerHTML = '<p class="small">No reviews yet.</p>'; return; }
    reviewsList.innerHTML = '';
    revs.forEach(r => {
      const el = document.createElement('div'); el.className='panel';
      el.innerHTML = `<div><strong>${r.userName||'Guest'}</strong> <span class="small">— ${r.rating}★</span></div><div class="small">${r.comment}</div><div class="small">${new Date(r.createdAt).toLocaleString()}</div>`;
      reviewsList.appendChild(el);
    });
  }

  authForm.addEventListener('submit', (e)=>{
    e.preventDefault();
    const pass = new FormData(authForm).get('pass');
    if(pass === ADMIN_PASS){
      dash.style.display = 'block'; authForm.style.display = 'none';
      renderOrders(); renderReviews();
    } else {
      alert('Incorrect admin password');
    }
  });
});
