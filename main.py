from fastapi import FastAPI, Request, WebSocket, WebSocketDisconnect
from fastapi.responses import HTMLResponse, PlainTextResponse, FileResponse
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates
from starlette.exceptions import HTTPException
from starlette.middleware.cors import CORSMiddleware
from pathlib import Path
import asyncio
import ast
from pynput.mouse import Button, Controller as mouseController
from pynput.keyboard import Key, Controller as keyboardController
import pyperclip
import uvicorn

mouse = mouseController()
keyboard = keyboardController()

JS_Key_Mapping = {
    "Backspace": Key.backspace,
    "Enter": Key.enter,
    "ArrowUp": Key.up,
    "ArrowDown": Key.down,
    "ArrowLeft": Key.left,
    "ArrowRight": Key.right,
    "Space": Key.space,
    " ": Key.space,
    "Shift": Key.shift,
    "Delete": Key.delete,
    "Tab": Key.tab,
    "CapsLock": Key.caps_lock,
    "Escape": Key.esc,
    "Control": Key.ctrl,
    "Alt": Key.alt,
    "Meta": Key.cmd
}

main_folder = Path(__file__).parent
app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)

templates = Jinja2Templates(directory=(Path.joinpath(main_folder, "templates")))

@app.exception_handler(HTTPException)
async def http_exception_handler(request: Request, exc: HTTPException):
    if exc.status_code == 404:
        return templates.TemplateResponse(request=request, name="404.html", context={})
    return PlainTextResponse(f"{exc.status_code} {exc.detail}", exc.status_code, exc.headers)

@app.get("/", response_class=HTMLResponse)
async def homepage(request: Request):
    return templates.TemplateResponse(request=request, name="index.html", context={})

@app.get("/favicon.ico", include_in_schema=False)
async def favicon():
    return FileResponse(Path.joinpath(main_folder, "static/image/icon.png"), media_type="image/png")

@app.websocket("/receive")
async def websocket_endpoint(websocket: WebSocket):
    await websocket.accept()
    print("Client connected")
    try:
        while True:
            data = await websocket.receive_text()
            data = ast.literal_eval(data)
            if (data[0] == "click"):
                if (data[1] == "L2"):
                    mouse.click(Button.left)
                elif (data[1] == "L1"):
                    mouse.press(Button.left)
                elif (data[1] == "M1"):
                    mouse.press(Button.middle)
                elif (data[1] == "R1"):
                    mouse.press(Button.right)
                elif (data[1] == "L0"):
                    mouse.release(Button.left)
                elif (data[1] == "M0"):
                    mouse.release(Button.middle)
                elif (data[1] == "R0"):
                    mouse.release(Button.right)
            elif (data[0] == "move"):
                mouse.move(data[1][0], data[1][1])
            elif (data[0] == "scroll"):
                mouse.scroll(-1*(data[1][1]/10), data[1][0]/10)
            elif (data[0] == "keyinput"):
                if (data[1][0] == "input"):
                    text = str(data[1][1])
                    if (len(text) <= 2):
                        keyboard.type(text)
                    else:
                        pyperclip.copy(text)
                        await asyncio.sleep(0.05)
                        with keyboard.pressed(Key.ctrl):
                            keyboard.press("v")
                            keyboard.release("v")
                elif (data[1][0] == "keydown"):
                    if data[1][1] in JS_Key_Mapping:
                        keyboard.press(JS_Key_Mapping[data[1][1]])
                elif (data[1][0] == "keyup"):
                    if data[1][1] in JS_Key_Mapping:
                        keyboard.release(JS_Key_Mapping[data[1][1]])
    except WebSocketDisconnect:
        print("WebSocket Disconnected")
    except Exception as e:
        print(f"Error {e}")
        await websocket.send_text(f"Error: {e}")
    finally:
        try:
            for button in Button:
                mouse.release(button)
        except:
            pass
        for key in [Key.shift, Key.ctrl, Key.alt, Key.cmd]:
            try:
                keyboard.release(key)
            except:
                pass

app.mount("/", StaticFiles(directory=(Path.joinpath(main_folder, "static"))), name="files")
if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)