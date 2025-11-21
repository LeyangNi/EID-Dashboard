import torch
from torchvision import models, transforms
from PIL import Image
import data.src.train_utils as train_utils
import data.src.model_utils as model_utils

MODEL_PATH = "Final_swins_test_0_0.828_best_state.pth"
IMAGE_PATH = "data/data/images/115845.jpg"
device = torch.device('cpu')

# 1. Initialize model architecture (match training!)
model_name = "swinsv2"
num_classes = 4
model, resize_image_size, input_size = model_utils.initialize_model(model_name, num_classes, keep_frozen=False, use_pretrained=False)

# 2. Load weights
model = train_utils.load_model_weight(MODEL_PATH, model=model, device=device)
model.eval()

transform = transforms.Compose([
    transforms.Resize((resize_image_size, resize_image_size)),
    transforms.CenterCrop((input_size, input_size)),
    transforms.ToTensor(),
    transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225])
])

img = Image.open(IMAGE_PATH).convert('RGB')
input_tensor = transform(img).unsqueeze(0).to(device)

# 4. Run inference
with torch.no_grad():
    output = model(input_tensor)
    output = torch.nn.functional.softmax(output, dim=1)  # Get probabilities
    prob, pred = torch.max(output, dim=1)                # Get predicted class and its probability

print("Softmax probabilities:", output)
print("Predicted class index:", pred.item())
print("Predicted class probability:", prob.item())