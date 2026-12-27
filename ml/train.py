"""Retrain the parking-space model on PKLot. Run on a GPU, e.g. Google Colab.

    pip install ultralytics==8.4.259
    python train.py --data /content/pklot/data.yaml

Copy the resulting best.pt into backend/.
"""
import argparse

from ultralytics import YOLO

parser = argparse.ArgumentParser()
parser.add_argument("--data", required=True, help="data.yaml of your PKLot export")
parser.add_argument("--epochs", type=int, default=60)
parser.add_argument("--model", default="yolo11s.pt")
args = parser.parse_args()

model = YOLO(args.model)
model.train(data=args.data, epochs=args.epochs, imgsz=640, patience=15, batch=16)
metrics = model.val(split="test")
print(f"precision {metrics.box.mp:.3f}  recall {metrics.box.mr:.3f}  mAP50 {metrics.box.map50:.3f}")
