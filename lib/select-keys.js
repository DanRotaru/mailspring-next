// Keys for the calendar's view list.
//
// The list is drawn by the page (partials/toolbar.less), so its keys pass
// through Mailspring's shortcuts, which leave text fields and selects alone but
// not the options in a list. Kept from them, the browser handles the keys.
function onKeyDown(e) {
  if (e.target instanceof HTMLOptionElement) e.stopPropagation();
}

module.exports = {
  start() {
    window.addEventListener('keydown', onKeyDown, true);
  },
  deactivate() {
    window.removeEventListener('keydown', onKeyDown, true);
  },
};
