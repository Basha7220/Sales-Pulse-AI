import os
import joblib
import numpy as np
import pandas as pd
from datetime import datetime, timedelta
from pathlib import Path
from typing import Optional, List, Dict, Any
import logging

from sklearn.linear_model import LinearRegression
from sklearn.ensemble import RandomForestRegressor
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import Pipeline
from sklearn.metrics import mean_absolute_error, r2_score

try:
    from xgboost import XGBRegressor
    XGBOOST_AVAILABLE = True
except ImportError:
    XGBOOST_AVAILABLE = False

try:
    from prophet import Prophet
    PROPHET_AVAILABLE = True
except ImportError:
    PROPHET_AVAILABLE = False

logger = logging.getLogger(__name__)
MODELS_DIR = Path("saved_models")
MODELS_DIR.mkdir(exist_ok=True)


def prepare_time_series(df: pd.DataFrame) -> pd.DataFrame:
    """Aggregate daily sales into monthly totals."""
    df = df.copy()
    df['ds'] = pd.to_datetime(df['ds'])
    df['y'] = pd.to_numeric(df['y'], errors='coerce').fillna(0)
    monthly = df.groupby(df['ds'].dt.to_period('M'))['y'].sum().reset_index()
    monthly['ds'] = monthly['ds'].dt.to_timestamp()
    monthly = monthly.sort_values('ds').reset_index(drop=True)
    return monthly


def add_features(df: pd.DataFrame) -> pd.DataFrame:
    """Add time-based features for ML models."""
    df = df.copy()
    df['month'] = df['ds'].dt.month
    df['quarter'] = df['ds'].dt.quarter
    df['year'] = df['ds'].dt.year
    df['month_of_year_sin'] = np.sin(2 * np.pi * df['month'] / 12)
    df['month_of_year_cos'] = np.cos(2 * np.pi * df['month'] / 12)
    df['trend'] = np.arange(len(df))
    return df


def train_linear_regression(df: pd.DataFrame) -> Dict[str, Any]:
    if len(df) < 3:
        raise ValueError("Not enough data to train (need at least 3 months)")
    
    df = add_features(df)
    feature_cols = ['trend', 'month', 'quarter', 'month_of_year_sin', 'month_of_year_cos']
    X = df[feature_cols]
    y = df['y']
    
    model = Pipeline([('scaler', StandardScaler()), ('lr', LinearRegression())])
    model.fit(X, y)
    
    preds = model.predict(X)
    mae = mean_absolute_error(y, preds)
    r2 = r2_score(y, preds)
    
    path = MODELS_DIR / "linear_regression.pkl"
    joblib.dump(model, path)
    logger.info(f"Linear Regression trained: MAE={mae:.2f}, R2={r2:.4f}")
    return {"model": "linear_regression", "mae": mae, "r2": r2, "samples": len(df)}


def train_random_forest(df: pd.DataFrame) -> Dict[str, Any]:
    if len(df) < 3:
        raise ValueError("Not enough data to train")
    
    df = add_features(df)
    feature_cols = ['trend', 'month', 'quarter', 'month_of_year_sin', 'month_of_year_cos']
    X = df[feature_cols]
    y = df['y']
    
    model = RandomForestRegressor(n_estimators=200, random_state=42, n_jobs=-1)
    model.fit(X, y)
    
    preds = model.predict(X)
    mae = mean_absolute_error(y, preds)
    r2 = r2_score(y, preds)
    
    path = MODELS_DIR / "random_forest.pkl"
    joblib.dump(model, path)
    logger.info(f"Random Forest trained: MAE={mae:.2f}, R2={r2:.4f}")
    return {"model": "random_forest", "mae": mae, "r2": r2, "samples": len(df)}


def train_xgboost(df: pd.DataFrame) -> Dict[str, Any]:
    if not XGBOOST_AVAILABLE:
        return {"model": "xgboost", "error": "XGBoost not available"}
    if len(df) < 3:
        raise ValueError("Not enough data to train")
    
    df = add_features(df)
    feature_cols = ['trend', 'month', 'quarter', 'month_of_year_sin', 'month_of_year_cos']
    X = df[feature_cols]
    y = df['y']
    
    model = XGBRegressor(n_estimators=300, learning_rate=0.05, max_depth=4, random_state=42)
    model.fit(X, y, eval_set=[(X, y)], verbose=False)
    
    preds = model.predict(X)
    mae = mean_absolute_error(y, preds)
    r2 = r2_score(y, preds)
    
    path = MODELS_DIR / "xgboost.pkl"
    joblib.dump(model, path)
    return {"model": "xgboost", "mae": mae, "r2": r2, "samples": len(df)}


def train_prophet(df: pd.DataFrame) -> Dict[str, Any]:
    if not PROPHET_AVAILABLE:
        return {"model": "prophet", "error": "Prophet not available"}
    if len(df) < 3:
        raise ValueError("Not enough data to train")
    
    prophet_df = df[['ds', 'y']].copy()
    model = Prophet(yearly_seasonality=True, weekly_seasonality=False, daily_seasonality=False,
                    changepoint_prior_scale=0.15)
    model.fit(prophet_df)
    
    path = MODELS_DIR / "prophet.pkl"
    joblib.dump(model, path)
    logger.info("Prophet model trained")
    return {"model": "prophet", "samples": len(df)}


def forecast_revenue(df: pd.DataFrame, months: int = 6) -> List[Dict[str, Any]]:
    """Generate ensemble forecast from all available trained models."""
    monthly = prepare_time_series(df)
    
    if len(monthly) < 2:
        # Generate synthetic forecast from last known value
        base = monthly['y'].mean() if len(monthly) > 0 else 10000
        results = []
        for i in range(1, months + 1):
            future_date = datetime.now() + timedelta(days=30 * i)
            results.append({
                "ds": future_date.strftime("%Y-%m"),
                "yhat": round(base * (1 + 0.05 * i), 2),
                "yhat_lower": round(base * 0.85, 2),
                "yhat_upper": round(base * 1.15, 2),
                "model": "trend_extrapolation"
            })
        return results
    
    forecasts_by_model = {}
    
    # Try each model
    for model_name, model_path in [
        ("linear_regression", MODELS_DIR / "linear_regression.pkl"),
        ("random_forest", MODELS_DIR / "random_forest.pkl"),
        ("xgboost", MODELS_DIR / "xgboost.pkl"),
    ]:
        if model_path.exists():
            try:
                model = joblib.load(model_path)
                future_rows = []
                for i in range(1, months + 1):
                    future_date = monthly['ds'].max() + pd.DateOffset(months=i)
                    row = {'ds': future_date, 'trend': len(monthly) + i,
                           'month': future_date.month, 'quarter': (future_date.month - 1) // 3 + 1,
                           'month_of_year_sin': np.sin(2 * np.pi * future_date.month / 12),
                           'month_of_year_cos': np.cos(2 * np.pi * future_date.month / 12)}
                    future_rows.append(row)
                
                future_df = pd.DataFrame(future_rows)
                feature_cols = ['trend', 'month', 'quarter', 'month_of_year_sin', 'month_of_year_cos']
                preds = model.predict(future_df[feature_cols])
                forecasts_by_model[model_name] = [max(0, p) for p in preds]
            except Exception as e:
                logger.warning(f"Model {model_name} prediction failed: {e}")

    # Prophet forecast
    if (MODELS_DIR / "prophet.pkl").exists() and PROPHET_AVAILABLE:
        try:
            prophet = joblib.load(MODELS_DIR / "prophet.pkl")
            future = prophet.make_future_dataframe(periods=months, freq='M')
            forecast = prophet.predict(future)
            tail = forecast.tail(months)
            forecasts_by_model['prophet'] = list(tail['yhat'].clip(lower=0))
        except Exception as e:
            logger.warning(f"Prophet prediction failed: {e}")

    if not forecasts_by_model:
        # Fallback: linear extrapolation
        last_vals = monthly['y'].values[-3:]
        slope = (last_vals[-1] - last_vals[0]) / max(len(last_vals) - 1, 1)
        forecasts_by_model['extrapolation'] = [max(0, last_vals[-1] + slope * (i + 1)) for i in range(months)]

    # Ensemble: average across models
    num_models = len(forecasts_by_model)
    results = []
    for i in range(months):
        model_preds = [v[i] for v in forecasts_by_model.values() if i < len(v)]
        avg_pred = sum(model_preds) / len(model_preds) if model_preds else 0
        std_pred = np.std(model_preds) if len(model_preds) > 1 else avg_pred * 0.1
        future_date = (monthly['ds'].max() + pd.DateOffset(months=i + 1))
        results.append({
            "ds": future_date.strftime("%Y-%m"),
            "yhat": round(avg_pred, 2),
            "yhat_lower": round(max(0, avg_pred - std_pred), 2),
            "yhat_upper": round(avg_pred + std_pred, 2),
            "models_used": list(forecasts_by_model.keys()),
        })

    return results


def get_model_info() -> List[Dict[str, Any]]:
    models = []
    for name, path in [
        ("Linear Regression", "linear_regression.pkl"),
        ("Random Forest", "random_forest.pkl"),
        ("XGBoost", "xgboost.pkl"),
        ("Prophet", "prophet.pkl"),
    ]:
        full_path = MODELS_DIR / path
        if full_path.exists():
            stat = full_path.stat()
            models.append({
                "name": name,
                "file": path,
                "size_kb": round(stat.st_size / 1024, 1),
                "trained_at": datetime.fromtimestamp(stat.st_mtime).isoformat(),
                "status": "ready"
            })
        else:
            models.append({"name": name, "file": path, "status": "not_trained"})
    return models
