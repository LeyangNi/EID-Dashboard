# Team10---Dashboard
## DESCRIPTION
This repository contains the code for Team 10's EID Dashboard project. The dashboard is built using HTML, CSS, and JavaScript for the frontend, and FastAPI for the backend. The backend serves a machine learning model for image inference and uploading images. This is deployed on an AWS EC2 instance.
<!-- ### Running the Dashboard Locally
For the static page, use `python3 -m http.server 8000`. Opening `http://localhost:8000/` should show the page.

### Running the Model Inference
To run the model inference, use the following command:
```bash
cd model
python test_model.py
```
Make sure to update the `MODEL_PATH` and `IMAGE_PATH` variables in `test_model.py` to point to your model weights and input image, respectively.

For images and labels, please download from [this link](https://www.designsafe-ci.org/data/browser/public/designsafe.storage.published/PRJ-5748/#detail-0989c54e-4865-4b39-8c44-7d8a88ca8ebb) and put them in the appropriate directories. -->

## INSTALLATION & SETUP
Can run on local machine or AWS EC2 instance.
### Local Setup
```bash
cd </path/to/dashboard-folder>
pip install -r model/requirements.txt
```
Open two terminals and run the following commands in each:

Terminal 1 (Frontend):
```bash
cd </path/to/dashboard-folder>
python3 -m http.server 8080
```
Terminal 2 (Backend):
```bash
cd </path/to/dashboard-folder>
uvicorn model.main:app --host 0.0.0.0 --port 8000
```
After finishing the annotation, the uploaded image files will be stored in `uploaded_images/`. The saliency maps will be stored in `saliency_maps/`. The collected image labels and GPS coordinates will be saved in `collected.txt`.
### Running Server on AWS EC2
#### Launch an EC2 Instance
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
#### Connect to Your Instance
```bash
ssh -i </path/to/your-key.pem> ubuntu@<your-ec2-public-ip>
```
#### Upload Folder from Local
```bash
scp -i </path/to/your-key.pem> -r </local/path/to/dashboard_folder> ubuntu@<your-ec2-public-ip>:/home/ubuntu/
```
#### Start & Stop EC2 Instance
Go to EC2 Dashboard & right click the instance and choose "Stop Instance". This can save costs when not in use. To restart, select the instance and click "Start Instance".
#### Elastic IP
To avoid changing IPs every time restart the instance, allocate an Elastic IP from the EC2 Dashboard and associate it with instance. Put the following content in `config.js` file in the dashboard folder with the following content:
```javascript
export const BACKEND_URL = "http://<your-elastic-ip>:8000"
```
#### Installation Packages on EC2
SSH to the EC2 instance and install necessary packages, and then run the FastAPI server:
```bash
pip3 install fastapi uvicorn pillow
# For torch and torchvision, the cached files can be large, so use --no-cache-dir to avoid storage issues
pip3 install --no-cache-dir torch torchvision
```
### EXECUTION
Open two terminal windows and SSH into your EC2 instance in both.
```bash
cd </path/to/dashboard-folder>
python3 -m http.server 8080 # For frontend
uvicorn model.main:app --host 0.0.0.0 --port 8000 # For backend
```
Go to `http://<your-ec2-ip>:8080` in your browser to access the dashboard.

After finishing the annotation, the uploaded image files will be stored in `uploaded_images/`. The saliency maps will be stored in `saliency_maps/`. The collected image labels and GPS coordinates will be saved in `collected.txt`.