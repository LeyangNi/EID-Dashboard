
import torch
from torchvision import transforms
from PIL import Image
import pandas as pd
from sklearn.metrics import confusion_matrix, ConfusionMatrixDisplay
import matplotlib.pyplot as plt
import data.src.train_utils as train_utils
import data.src.model_utils as model_utils

MODEL_PATH = "best_state.pth"
LABEL_PATH = "data/data/labels/label_final_test.tsv"
IMAGE_DIR = "data/data/images/"
device = torch.device('cpu')

# Initialize model architecture
model_name = "swinsv2"
num_classes = 4
model, resize_image_size, input_size = model_utils.initialize_model(model_name, num_classes, keep_frozen=False, use_pretrained=False)

# Load weights
model = train_utils.load_model_weight(MODEL_PATH, model=model, device=device)
model.eval()

transform = transforms.Compose([
    transforms.Resize((resize_image_size, resize_image_size)),
    transforms.CenterCrop((input_size, input_size)),
    transforms.ToTensor(),
    transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225])
])

# Read first 2000 image paths and labels from TSV
df = pd.read_csv(LABEL_PATH, sep='\t')
df = df.head(10000)
image_paths = df['image_path'].tolist()
labels = df['damage_severity'].tolist()

label_mapping = {3: 0, 0: 1, 1: 2, 2: 3}

y_true = []
y_pred = []

cnt = 0
for img_path, label in zip(image_paths, labels):
    print(cnt)
    cnt += 1
    img_full_path = IMAGE_DIR + img_path
    try:
        img = Image.open(img_full_path)
        if img.mode != 'RGB':
            img = img.convert('RGB')
        input_tensor = transform(img).unsqueeze(0).to(device)
        with torch.no_grad():
            output = model(input_tensor)
            output = torch.nn.functional.softmax(output, dim=1)
            pred = torch.argmax(output, dim=1).item()
        # print(f"True label: {label}, Predicted: {pred}")
        y_true.append(label)
        y_pred.append(label_mapping[pred])
        # print(f"After True label: {label}, Predicted: {label_mapping[pred]}")
    except Exception as e:
        print(f"Error processing {img_full_path}: {e}")

# Compute confusion matrix
cm = confusion_matrix(y_true, y_pred)
disp = ConfusionMatrixDisplay(confusion_matrix=cm)
disp.plot(cmap=plt.cm.Blues)
plt.title(f"Confusion Matrix (First {cnt} Images)")
plt.savefig(f"confusion_matrix_first_{cnt}.png")
plt.close()