# Team10---Dashboard
## Usage
### Running the Dashboard Locally
For the static page, use `python3 -m http.server 8000`. Opening `http://localhost:8000/` should show the page.

### Running the Model Inference
To run the model inference, use the following command:
```bash
cd model
python test_model.py
```
Make sure to update the `MODEL_PATH` and `IMAGE_PATH` variables in `test_model.py` to point to your model weights and input image, respectively.

For images and labels, please download from [this link](https://www.designsafe-ci.org/data/browser/public/designsafe.storage.published/PRJ-5748/#detail-0989c54e-4865-4b39-8c44-7d8a88ca8ebb) and put them in the appropriate directories.

### Running Server on AWS EC2
#### Launch an EC2 Instance
- Go to the AWS Console and select EC2 from the services menu.
- Click "Launch Instance".
- Name your instance (e.g., DVA-project).
- Choose an Amazon Machine Image (AMI):
  - Select Ubuntu Server 22.04 LTS (recommended for Python projects).
- Choose Instance Type:
  - For testing, select t3.micro (free tier eligible).
- Key Pair:
  - Create a new key pair or use an existing one.
  - Download the .pem file—you’ll need it to SSH into your instance.
- Network Settings:
  - Allow SSH (port 22) from your IP.
  - Add a rule to allow HTTP (port 80) and/or a custom TCP rule for your FastAPI port (e.g., 8000) from anywhere (0.0.0.0/0).
- Storage:
  - Default (8 GB) is fine for most cases.
Click "Launch Instance".
#### Connect to Your Instance
```bash
ssh -i /path/to/your-key.pem ubuntu@<your-ec2-public-ip>
```
#### Upload Folder from Local
Can change the file on EC2 anytime.
```bash
scp -i /path/to/your-key.pem -r /local/path/to/folder ubuntu@<your-ec2-public-ip>:/home/ubuntu/
```
#### Stop & Start EC2 Instance
Go to EC2 Dashboard & right click your instance & choose "Stop Instance". This can save costs when not in use. To restart, select the instance and click "Start Instance".
#### Elastic IP
To avoid changing IPs every time you restart your instance, allocate an Elastic IP from the EC2 Dashboard and associate it with instance.
#### Run Backend Server
SSH to the EC2 instance and install necessary packages, and then run the FastAPI server:
```bash
pip3 install fastapi uvicorn pillow torch torchvision
uvicorn model.main:app --host 0.0.0.0 --port 8000
```
## Test
### Test API Endpoint
```bash
curl -X POST -F "image=@<your-image-file-path>" http://<your-ec2-ip>:8000/predict
```
### Test on EC2 Instance
Open two terminal windows and SSH into your EC2 instance in both.
bash```
python3 -m http.server 8080 # For frontend
uvicorn model.main:app --host 0.0.0.0 --port 8000 # For backend
```
Go to `http://<your-ec2-ip>:8080` in your browser to access the dashboard.