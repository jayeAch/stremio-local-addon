const S = require('http').Server.prototype, emit = S.emit
S.emit = function (ev, a) {
  if (ev === 'request') console.log('REQ', a.method, a.url)
  if (ev === 'clientError') console.log('BAD REQUEST (https?)', a.code)
  return emit.apply(this, arguments)
}
