DESCRIPTION
===========
This repository contains the code for Team 10's EID Dashboard project.
The dashboard is built using HTML, CSS, and JavaScript for the frontend, and FastAPI for the backend.
The backend serves a machine learning model for image inference and uploading images.
This is deployed on an AWS EC2 instance.
The link to the dataset https://www.designsafe-ci.org/data/browser/public/designsafe.storage.published/PRJ-5748/#detail-0989c54e-4865-4b39-8c44-7d8a88ca8ebb

REPOSITORY STRUCTURE
====================
team10final/
├── README.txt              - This file: user guide with description, installation, and execution instructions
├── CODE/                   - All source code for the project
│   ├── *.html             - Frontend HTML files (home, upload, annotation, statistics, etc.)
│   ├── *.js, *.css        - JavaScript and CSS files for the frontend
│   ├── model/             - Backend FastAPI server and ML model code
│   │   ├── main.py        - FastAPI application with inference endpoints
│   │   ├── requirements.txt - Python dependencies
│   │   └── best_state.pth - Trained model weights
│   ├── uploaded_images/   - Directory for user-uploaded images
│   ├── saliency_maps/     - Directory for generated saliency maps
│   └── collected.txt      - Stores collected annotations and GPS coordinates
└── DOC/                    - Documentation folder
    ├── team010report.pdf  - Project report 
    └── team010poster.pdf  - Final poster 

INSTALLATION & SETUP
====================
Can run on (1) local machine or (2) AWS EC2 instance.

(1) Local Setup:
---------------

cd </path/to/dashboard-folder>
pip install -r model/requirements.txt

Terminal 1 (Frontend):

cd </path/to/dashboard-folder>
python3 -m http.server 8080

Terminal 2 (Backend):

cd </path/to/dashboard-folder>
uvicorn model.main:app --host 0.0.0.0 --port 8000

After finishing the annotation, the uploaded image files will be stored in `uploaded_images/`. The saliency maps will be stored in `saliency_maps/`. The collected image labels and GPS coordinates will be saved in `collected.txt`.

(2) Running Server on AWS EC2 instance:
---------------------------------------

Launch an EC2 Instance
- Go to the AWS Console and select EC2 from the services menu.
- Click "Launch Instance".
- Name your instance (e.g., DVA-project).
- Choose an Amazon Machine Image (AMI):
  - Select Ubuntu Server 22.04 LTS (recommended for Python projects).
- Choose Instance Type:
  - For testing, select t3.medium in order to have more computational resources and memory for model inference.
- Key Pair:
  - Create a new key pair or use an existing one.
  - Download the .pem file. Will need it to SSH into your instance.
- Network Settings:
  - Allow SSH (port 22) from your IP.
  - Add a rule to allow HTTP (port 80) and a custom TCP rule for FastAPI port (e.g., 8000, 8080) from anywhere (0.0.0.0/0).
- Storage:
  - Choose 16GB.
Click "Launch Instance".

Connect to Your Instance:

ssh -i </path/to/your-key.pem> ubuntu@<your-ec2-public-ip>

Upload Folder from Local:

scp -i </path/to/your-key.pem> -r </local/path/to/dashboard_folder> ubuntu@<your-ec2-public-ip>:/home/ubuntu/

Start & Stop EC2 Instance:
Go to EC2 Dashboard & right click the instance and choose "Stop Instance". This can save costs when not in use. To restart, select the instance and click "Start Instance".

Elastic IP:
To avoid changing IPs every time restart the instance, allocate an Elastic IP from the EC2 Dashboard and associate it with instance. Put the following content in `config.js` file in the dashboard folder with the following content:

export const BACKEND_URL = "http://<your-elastic-ip>:8000"

Installation Packages on EC2:
SSH to the EC2 instance and install necessary packages, and then run the FastAPI server:

pip3 install -r model/requirements.txt

For torch and torchvision, the cached files can be large, so use --no-cache-dir to avoid storage issues
pip3 install --no-cache-dir torch torchvision

EXECUTION
=========

For running in local:
---------------------

Open two terminal windows.

Terminal 1 (Frontend):

cd </path/to/dashboard-folder>
python3 -m http.server 8080

Terminal 2 (Backend):

cd </path/to/dashboard-folder>
uvicorn model.main:app --host 0.0.0.0 --port 8000

Go to `http://localhost:8080` in your browser to access the dashboard.

For running on AWS EC2 instance:
--------------------------------
Open two terminal windows and SSH into your EC2 instance in both.

Terminal 1 (Frontend):

cd </path/to/dashboard-folder>
python3 -m http.server 8080 # For frontend

Terminal 2 (Backend):

cd </path/to/dashboard-folder>
uvicorn model.main:app --host 0.0.0.0 --port 8000 # For backend

Go to `http://<your-ec2-ip>:8080` in your browser to access the dashboard.

After finishing the annotation, the uploaded image files will be stored in `uploaded_images/`. The saliency maps will be stored in `saliency_maps/`. The collected image labels and GPS coordinates will be saved in `collected.txt`.

UI USAGE GUIDE
==============
1. Open the dashboard in a browser:
   - Local: `http://localhost:8080/upload.html`
   - EC2: `http://<your-ec2-ip>:8080/upload.html`
2. On the **Upload Image** page:
   - Click **"Browse Files"** to select an image (JPG/PNG/WEBP). A preview of the image will appear in the center.
   - (Optional) Click **"Add GPS Coordinate"** to open the map, then click on the map to select the image location (latitude and longitude).
   - Click **"Submit"** to send the image (and optional GPS) to the backend; the system runs the model and then automatically redirects you to the annotation page.
3. On the **Annotation** page:
   - The left side shows the uploaded image, the selected GPS coordinates (if any), and the model's damage prediction and saliency map.
   - The right side guides you through a short series of yes/no questions and damage-severity options; click the buttons that best describe the image.
   - At the end of the flow, click **"Submit Assessment"** to save your annotation; you will see a confirmation message and can return to the home or upload page.
4. Navigation:
   - Use the **"Home"** button in the top navigation to return to the main landing page.
   - Use **"View Statistics"** to open the statistics page, where you can see aggregated information from previous annotations.
