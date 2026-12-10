"""Расчеты для различных управленческих отчетов."""
from .periods import valid_period
import pandas as pd

REPORT_TYPES = {"plan_fact", "dynamics", "expenses"}

def report_data(frame: pd.DataFrame, report_type: str, start: str, end: str = "", indicator: str = "") -> pd.DataFrame:
    if report_type not in REPORT_TYPES:
        raise ValueError("Неизвестный тип отчета")
    if not valid_period(start) or (end and not valid_period(end)):
        raise ValueError("Укажите действительный месяц или дату")
    if len(start) == 7:
        frame = frame.assign(period=frame.period.str.slice(0, 7))
    else:
        frame = frame.loc[frame.period.str.len() == 10]
    if report_type == "dynamics":
        if len(end) != len(start) or end < start:
            raise ValueError("Для анализа динамики укажите корректный диапазон периодов")
        if not indicator.strip():
            raise ValueError("Для анализа динамики укажите показатель (категорию)")
        data = frame.loc[frame.period.between(start, end) & (frame.category == indicator.strip())]
        if data.empty:
            raise ValueError("За выбранный диапазон записи не найдены")
        result = data.groupby("period", as_index=False, sort=True)[["plan", "fact"]].sum()
        result["change_pct"] = ((result["fact"].pct_change(fill_method=None) * 100).replace([float("inf"), -float("inf")], float("nan"))).replace(
            [float("inf"), float("-inf")], float("nan")
        )
        return result
    last = end if len(start) == 10 and end else start
    if len(last) != len(start) or last < start:
        raise ValueError("Конец периода раньше начала или имеет другой формат")
    data = frame.loc[frame.period.between(start, last)]
    if data.empty:
        raise ValueError(f"За период {start} записи не найдены")
    if report_type == "expenses":
        data = data.loc[data.kind == "expense"]
        if data.empty:
            raise ValueError("Для отчета о расходах нужны строки с kind=expense")
        if (data.fact < 0).any():
            raise ValueError("Для структуры расходов укажите положительные значения fact")
        result = data.groupby("category", as_index=False, sort=True)[["fact"]].sum()
        total = result.fact.sum()
        if total <= 0:
            raise ValueError("Общая сумма расходов должна быть больше нуля")
        result["total_expenses"] = total
        result["share_pct"] = result.fact / total * 100
        result["total_expenses"] = total
        return result.sort_values("fact", ascending=False).reset_index(drop=True)
    from .calculations import calculate
    return calculate(frame, start, last)
