from fastapi import FastAPI, File, UploadFile, Request
from fastapi.responses import JSONResponse
from PIL import Image
from collections import Counter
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
COLLECTED_FILE = "collected.txt"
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
    model_classification = data.get("model_classification")
    latitude = data.get("latitude")
    longitude = data.get("longitude")
    timestamp = data.get("timestamp")
    # Optionally, you can also get the image file path if you want to store it
    image_path = data.get("image_path", "")  # If you want to pass this from frontend

    # Compose a line for the collected.txt file
    # Format: timestamp,latitude,longitude,classification,image_path
    line = f"{timestamp},{latitude},{longitude},{classification},{model_classification},{image_path}\n"

    # Save to collected.txt (append mode)
    with open("collected.txt", "a") as f:
        f.write(line)

    return {"message": "Annotation submitted successfully"}

@app.get("/user-statistics")
async def user_statistics():
    if not os.path.exists(COLLECTED_FILE):
        return {
            "overview": {
                "total": 0,
                "agreementRate": 0,
                "mostCommon": None,
                "latestActivity": None,
                "labelCounts": {"DS0": 0, "DS1": 0, "DS2": 0, "DS3": 0},
            },
            "submissions": [],
            "agreementTimeline": [],
            "confusionMatrix": {
                "DS0": {"DS0": 0, "DS1": 0, "DS2": 0, "DS3": 0},
                "DS1": {"DS0": 0, "DS1": 0, "DS2": 0, "DS3": 0},
                "DS2": {"DS0": 0, "DS1": 0, "DS2": 0, "DS3": 0},
                "DS3": {"DS0": 0, "DS1": 0, "DS2": 0, "DS3": 0},
            },
        }

    label_counts = Counter()
    submissions = []
    total = 0
    agree = 0
    total_with_model = 0

    labels = ["DS0", "DS1", "DS2", "DS3"]
    confusion_counts = {
        u: {m: 0 for m in labels}
        for u in labels
    }
    agreement_timeline = []

    with open(COLLECTED_FILE, "r") as f:
        for line in f:
            line = line.strip()
            if not line:
                continue
            parts = line.split(",")

            if len(parts) == 5:
                timestamp, lat, lon, user_label, image_path = parts
                model_label = None
            elif len(parts) >= 6:
                timestamp, lat, lon, user_label, model_label, image_path = parts[:6]
            else:
                continue

            total += 1
            label_counts[user_label] += 1

            if model_label not in (None, "", "None"):
                total_with_model += 1
                is_agree = int(user_label == model_label)
                if is_agree:
                    agree += 1

                if user_label in labels and model_label in labels:
                    confusion_counts[user_label][model_label] += 1

                cumulative_rate = int(round(agree * 100.0 / total_with_model))
                agreement_timeline.append({
                    "timestamp": timestamp,
                    "index": total_with_model,
                    "agree": is_agree,
                    "cumulativeRate": cumulative_rate,
                })

            def parse_float(x):
                if x in (None, "", "None", "null"):
                    return None
                try:
                    return float(x)
                except ValueError:
                    return None

            lat_val = parse_float(lat)
            lon_val = parse_float(lon)

            submissions.append({
                "timestamp": timestamp,
                "imageUrl": "/" + image_path.lstrip("/"),
                "userClassification": user_label,
                "modelClassification": model_label,
                "latitude": lat_val,
                "longitude": lon_val,
            })

    if total_with_model > 0:
        agreement_rate = int(round(agree * 100.0 / total_with_model))
    else:
        agreement_rate = 0

    most_common = max(label_counts.items(), key=lambda kv: kv[1])[0] if label_counts else None
    latest_activity = submissions[-1]["timestamp"] if submissions else None

    overview = {
        "total": total,
        "agreementRate": agreement_rate,
        "mostCommon": most_common,
        "latestActivity": latest_activity,
        "labelCounts": {
            "DS0": label_counts.get("DS0", 0),
            "DS1": label_counts.get("DS1", 0),
            "DS2": label_counts.get("DS2", 0),
            "DS3": label_counts.get("DS3", 0),
        },
    }

    return {
        "overview": overview,
        "submissions": submissions,
        "agreementTimeline": agreement_timeline,
        "confusionMatrix": confusion_counts,
    }
