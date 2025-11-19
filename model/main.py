from fastapi import FastAPI, File, UploadFile, Request
from fastapi.responses import JSONResponse
from PIL import Image
import torch
import model.data.src.train_utils as train_utils
import model.data.src.model_utils as model_utils
from torchvision import transforms
import os
from fastapi.middleware.cors import CORSMiddleware
from torchcam.methods import SmoothGradCAMpp
import base64
import io

MODEL_PATH = "model/best_state.pth"
device = torch.device('cpu')
model_name = "swinsv2"
num_classes = 4
model, resize_image_size, input_size = model_utils.initialize_model(model_name, num_classes, keep_frozen=False, use_pretrained=False)
model = train_utils.load_model_weight(MODEL_PATH, model=model, device=device)
model.eval()

# print(model)

transform = transforms.Compose([
    transforms.Resize((resize_image_size, resize_image_size)),
    transforms.CenterCrop((input_size, input_size)),
    transforms.ToTensor(),
    transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225])
])

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

label_mapping = {3: 0, 0: 1, 1: 2, 2: 3}
@app.post("/predict")
async def predict(image: UploadFile = File(...)):
    img = Image.open(image.file)
    if img.mode != 'RGB':
        img = img.convert('RGB')
    input_tensor = transform(img).unsqueeze(0).to(device)
    with torch.no_grad():
        output = model(input_tensor)
        output = torch.nn.functional.softmax(output, dim=1)
        prob, pred = torch.max(output, dim=1)
    reordered_probs = [0] * len(label_mapping)
    for orig_idx, mapped_idx in label_mapping.items():
        reordered_probs[mapped_idx] = float(output.squeeze()[orig_idx])
    return JSONResponse(content={
        "predicted_class": int(label_mapping[pred.item()]),
        "probability": float(prob.item()),
        "probabilities": reordered_probs
    })

UPLOAD_DIR = "uploaded_images"
os.makedirs(UPLOAD_DIR, exist_ok=True)
SALIENCY_DIR = "saliency_maps"
os.makedirs(SALIENCY_DIR, exist_ok=True)

@app.post("/upload")
async def upload(image: UploadFile = File(...)):
    model, resize_image_size, input_size = model_utils.initialize_model(model_name, num_classes, keep_frozen=False, use_pretrained=False)
    model = train_utils.load_model_weight(MODEL_PATH, model=model, device=device)
    model.eval()

    # Save the uploaded image to disk
    file_location = os.path.join(UPLOAD_DIR, image.filename)
    with open(file_location, "wb") as f:
        f.write(await image.read())

    # Open and process the image for inference
    img = Image.open(file_location)
    if img.mode != 'RGB':
        img = img.convert('RGB')
    input_tensor = transform(img).unsqueeze(0).to(device)
    # print(model)
    # print(model.norm)
    cam_extractor = SmoothGradCAMpp(model, target_layer="permute")

    output = model(input_tensor)
    output_softmax = torch.nn.functional.softmax(output, dim=1)
    prob, pred = torch.max(output_softmax, dim=1)
    
    class_idx = pred.item()
    activation_map = cam_extractor(class_idx, output)
    cam_extractor.reset_hooks()
    cam = activation_map[0].cpu().numpy()
    # print("CAM shape:", cam.shape)
    cam = cam.squeeze()
    # Normalize
    cam_min, cam_max = cam.min(), cam.max()
    if cam_max > cam_min:
        cam = (cam - cam_min) / (cam_max - cam_min)
    else:
        cam = cam * 0

    cam_img = Image.fromarray((cam * 255).astype("uint8")).resize(img.size)
    overlay = Image.blend(img.convert("RGBA"), cam_img.convert("RGBA"), alpha=0.5)

    saliency_filename = f"saliency_{os.path.splitext(image.filename)[0]}.png"
    saliency_path = os.path.join(SALIENCY_DIR, saliency_filename)
    overlay.save(saliency_path, format='PNG')

    return JSONResponse(content={
        "predicted_class": int(pred.item()),
        "probability": float(prob.item()),
        "probabilities": output_softmax.squeeze().tolist(),
        "saved_path": file_location,
        "saliency_map_url": f"/saliency_maps/{saliency_filename}"
    })

@app.post("/submit-annotation")
async def submit_annotation(request: Request):
    data = await request.json()
    # Extract fields
    classification = data.get("classification")
    latitude = data.get("latitude")
    longitude = data.get("longitude")
    timestamp = data.get("timestamp")
    # Optionally, you can also get the image file path if you want to store it
    image_path = data.get("image_path", "")  # If you want to pass this from frontend

    # Compose a line for the collected.txt file
    # Format: timestamp,latitude,longitude,classification,image_path
    line = f"{timestamp},{latitude},{longitude},{classification},{image_path}\n"

    # Save to collected.txt (append mode)
    with open("collected.txt", "a") as f:
        f.write(line)

    return {"message": "Annotation submitted successfully"}