function sendingToServer(action, data) {
  var payload = "['" + action + "'," + data + "]";
  if (socket.readyState === WebSocket.OPEN) {
    socket.send(payload);
  } else {
    keyboard_input.value = "";
    connectSocket();
  }
}

const mouse_select = document.getElementById("mouse_select");
const keyboard_select = document.getElementById("keyboard_select");
const mouse_control = document.getElementById("mouse_control");
const keyboard_control = document.getElementById("keyboard_control");
const touchpad = document.getElementById('touchpad');
const keyboard_input = document.getElementById("input");

function fullScreen() {
  document.querySelector("html").requestFullscreen();
}

mouse_select.addEventListener("click", () => {
  fullScreen();
  keyboard_control.style.display = "none";
  mouse_control.style.display = "flex";
  if (!mouse_select.classList.contains("active")) {
    mouse_select.classList.add("active");
  }
  if (keyboard_select.classList.contains("active")) {
    keyboard_select.classList.remove("active");
  }
});
keyboard_select.addEventListener("click", () => {
  fullScreen();
  mouse_control.style.display = "none";
  keyboard_control.style.display = "flex";
  keyboard_input.focus();
  if (!keyboard_select.classList.contains("active")) {
    keyboard_select.classList.add("active");
  }
  if (mouse_select.classList.contains("active")) {
    mouse_select.classList.remove("active");
  }
});

mouse_select.click();

var websocket_url = "";
if (window.location.protocol == "http:") {
  websocket_url += "ws://";
} else if (window.location.protocol == "https:") {
  websocket_url += "wss://";
}
websocket_url += window.location.hostname;
if (window.location.port != "") {
  websocket_url += ":" + window.location.port;
}
websocket_url += "/receive";

let socket = new WebSocket(websocket_url);

function connectSocket(){
  if (socket.readyState === WebSocket.CLOSED){
    socket = new WebSocket(websocket_url);
  }
  socket.onopen = () => {
    console.log("WebSocket Connected.");
  };
  socket.onmessage = (e) => {
    alert(e.data);
    keyboard_input.value = "";
    socket.onmessage = null;
    socket.close();
    connectSocket();
  }
}

document.addEventListener("visibilitychange", () => {
  connectSocket();
});

connectSocket();


const id_list = ["left", "middle", "right"];

const button_code = [
  "'L1'",
  "'M1'",
  "'R1'",
  "'L0'",
  "'M0'",
  "'R0'"];

let c = 0, l, d = String.fromCharCode(0);
let x, y, xf, yf, xl, yl, mlist;
let s, t, sf, tf, sl, tl, slist;
let keylist, letter;

touchpad.addEventListener('touchstart', (event) => {
  if (!touchpad.classList.contains("click")) {
    touchpad.classList.add("click");
  }
  c = 1;

  e = event.touches;
  l = e.length;
  if (l == 1) {
    xf = e[(l - 1)].clientX;
    yf = e[(l - 1)].clientY;
  } else if (l == 2) {
    sf = e[(l - 1)].clientY;
    tf = e[(l - 1)].clientX;
  }
});

touchpad.addEventListener('touchmove', (event) => {
  if (!touchpad.classList.contains("move")) {
    touchpad.classList.add("move");
  }
  c = 0;
  
  e = event.touches;
  l = e.length;
  if (l == 1) {
    xl = e[(l - 1)].clientX;
    yl = e[(l - 1)].clientY;
    x = Math.round(xl - xf);
    y = Math.round(yl - yf);
    xf = xl;
    yf = yl;
    mlist = "[" + String(x) + "," + String(y) + "]"
    sendingToServer("move", mlist);
  } else if (l == 2) {
    sl = e[(l - 1)].clientY;
    tl = e[(l - 1)].clientX;
    s = Math.round(sl - sf);
    t = Math.round(tl - tf);
    sf = sl;
    tf = tl;
    slist = "[" + String(s) + "," + String(t) + "]"
    sendingToServer("scroll", slist);
  }
  var now = new Date().getTime();
  while (new Date().getTime() < (now + 100)) {}
});

touchpad.addEventListener('touchend', (event) => {
  if (c) {
    sendingToServer("click", "'L2'")
    touchpad.classList.add("move");
  }
  touchpad.classList.remove("move");
  touchpad.classList.remove("click");
});


for (let i = 0; i < id_list.length; i++) {
  document.getElementById(id_list[i]).addEventListener("touchstart", function () {
    sendingToServer("click", button_code[i]);
  });
  document.getElementById(id_list[i]).addEventListener("touchend", function () {
    sendingToServer("click", button_code[i + 3]);
  });
}

["keydown", "keyup", "input"].forEach(eventName => {
  keyboard_input.addEventListener(eventName, (e) => {
    if (eventName == "input") {
      if (e.data != null) {
        letter = e.data
        letter = "'" + letter.replaceAll("'", "\\'").replaceAll('"', '\\"').replaceAll("\n", "\\n") + "'";
        keylist = `['${eventName}', ${letter}]`;
      } else {
        return;
      }
    }
    if (eventName == "keydown" || eventName == "keyup") {
      if (e.keyCode != 229) {
        keylist = `['${eventName}', '${e.key}', '${e.code}', ${e.keyCode}]`;
      } else {
        return;
      }
    }
    sendingToServer("keyinput", keylist);
  });
});
