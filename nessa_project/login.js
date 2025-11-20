document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('loginForm');
  const result = document.getElementById('result');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const email = (fd.get('email')||'').trim();
    const password = (fd.get('password')||'').trim();
    try{
      const u = Store.authenticate(email, password);
      if(!u) throw new Error('Invalid credentials');
      result.textContent = 'Signed in — redirecting to your account.';
      result.style.color = 'green';
      setTimeout(() => { location.href = 'account.html'; }, 700);
    }catch(err){ result.textContent = err.message || 'Login failed'; result.style.color = 'crimson'; }
  });
});
