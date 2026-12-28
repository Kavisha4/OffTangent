const target = document.getElementById('google');
const status = document.getElementById('status');
if (target && window.google?.accounts?.id) {
  google.accounts.id.initialize({
    client_id: target.dataset.client,
    nonce: target.dataset.nonce,
    async callback({credential}) {
      try {
        const response = await fetch('/auth/google', {
          method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({credential})
        });
        if (!response.ok) throw Error();
        location.replace('/member');
      } catch { status.textContent='Sign-in failed. Refresh this page and try again.'; }
    }
  });
  google.accounts.id.renderButton(target,{theme:'filled_black',size:'large',shape:'pill'});
} else if (status) {
  status.textContent='Google sign-in could not load. Refresh the page to retry.';
}
