from fastapi import APIRouter, HTTPException, BackgroundTasks
from typing import Optional
import logging

from app.models.database import get_sales_df, get_leads_df
from app.models.forecaster import (
    prepare_time_series,
    train_linear_regression,
    train_random_forest,
    train_xgboost,
    train_prophet,
    forecast_revenue,
    get_model_info,
)

router = APIRouter()
logger = logging.getLogger(__name__)


@router.get("/revenue")
def get_revenue_forecast(months: int = 6, salesperson_id: Optional[str] = None):
    """Generate revenue forecast using ensemble ML models."""
    try:
        df = get_sales_df(salesperson_id)
        if df.empty:
            raise HTTPException(status_code=404, detail="No sales data available for forecasting")
        
        predictions = forecast_revenue(df, months=months)
        monthly = prepare_time_series(df)
        
        historical = [
            {"ds": row['ds'].strftime("%Y-%m"), "y": round(float(row['y']), 2)}
            for _, row in monthly.iterrows()
        ]
        
        return {
            "historical": historical,
            "forecast": predictions,
            "months_forecasted": months,
            "data_points": len(monthly),
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Forecast error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/conversion")
def get_conversion_forecast():
    """Forecast lead conversion rates."""
    try:
        df = get_leads_df()
        if df.empty:
            raise HTTPException(status_code=404, detail="No leads data available")
        
        won = df[df['status'] == 'won'].copy()
        total_by_date = df.groupby('date')['count'].sum().reset_index()
        won_by_date = won.groupby('date')['count'].sum().reset_index() if not won.empty else total_by_date.assign(count=0)
        
        merged = total_by_date.merge(won_by_date, on='date', how='left', suffixes=('_total', '_won'))
        merged['count_won'] = merged['count_won'].fillna(0)
        merged['conversion_rate'] = (merged['count_won'] / merged['count_total'] * 100).round(2)
        
        return {
            "conversion_history": merged[['date', 'count_total', 'count_won', 'conversion_rate']].tail(30).to_dict(orient='records'),
            "avg_conversion_rate": round(merged['conversion_rate'].mean(), 2),
            "trend": "improving" if merged['conversion_rate'].iloc[-1] > merged['conversion_rate'].mean() else "declining"
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/retrain")
async def retrain_models(background_tasks: BackgroundTasks, salesperson_id: Optional[str] = None):
    """Retrain all ML models with latest data."""
    async def _train():
        try:
            df = get_sales_df(salesperson_id)
            if df.empty:
                logger.warning("No data available for training")
                return
            monthly = prepare_time_series(df)
            results = {}
            for trainer, name in [
                (train_linear_regression, "linear_regression"),
                (train_random_forest, "random_forest"),
                (train_xgboost, "xgboost"),
                (train_prophet, "prophet"),
            ]:
                try:
                    results[name] = trainer(monthly)
                except Exception as e:
                    results[name] = {"error": str(e)}
                    logger.warning(f"{name} training failed: {e}")
            logger.info(f"Retraining complete: {results}")
        except Exception as e:
            logger.error(f"Retraining error: {e}")

    background_tasks.add_task(_train)
    return {"message": "Model retraining started in background", "status": "training"}


@router.get("/models")
def list_models():
    """List all trained models and their status."""
    return {"models": get_model_info()}
