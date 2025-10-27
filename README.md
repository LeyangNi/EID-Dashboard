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