from pathlib import Path
import pandas as pd
from pptx import Presentation
from pptx.chart.data import CategoryChartData
from pptx.dml.color import RGBColor
from pptx.enum.chart import XL_CHART_TYPE, XL_MARKER_STYLE
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.util import Inches, Pt
from .content import SlideContent

CHART_TYPES = {
    "column": XL_CHART_TYPE.COLUMN_CLUSTERED,
    "bar": XL_CHART_TYPE.BAR_CLUSTERED,
    "line": XL_CHART_TYPE.LINE,
}

EXPENSE_COLORS = (
    "2B6CB0", "D97706", "2F855A", "805AD5", "C53030",
    "0E7490", "A16207", "BE185D", "475569",
)

STYLES = {
    "corporate": {"background": "FFFFFF", "title": "19324B", "accent": "2B6CB0", "text": "263445", "header": "DCEAF7", "secondary": "E8A23A"},
    "minimal": {"background": "FFFFFF", "title": "202020", "accent": "555555", "text": "333333", "header": "F0F0F0", "secondary": "A0A0A0"},
    "dark": {"background": "16202D", "title": "FFFFFF", "accent": "63C7D4", "text": "E7EDF4", "header": "304356", "secondary": "F2BD68"},
}

def rgb(value: str) -> RGBColor:
    return RGBColor.from_string(value)

def fill_background(slide, color: str):
    slide.background.fill.solid()
    slide.background.fill.fore_color.rgb = rgb(color)

def text_box(slide, value, left, top, width, height, size, color, bold=False):
    shape = slide.shapes.add_textbox(Inches(left), Inches(top), Inches(width), Inches(height))
    frame = shape.text_frame
    frame.word_wrap = True
    frame.text = str(value)
    for paragraph in frame.paragraphs:
        paragraph.font.name = "Aptos"
        paragraph.font.size = Pt(size)
        paragraph.font.bold = bold
        paragraph.font.color.rgb = rgb(color)
    return shape

def add_cover(prs, title, subtitle, author, period, style):
    slide = prs.slides.add_slide(prs.slide_layouts[6])
    fill_background(slide, style["background"])
    stripe = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0), Inches(0), Inches(.23), prs.slide_height)
    stripe.fill.solid(); stripe.fill.fore_color.rgb = rgb(style["accent"])
    stripe.line.fill.background()
    text_box(slide, title, 1.0, 1.75, 11.2, 1.7, 36, style["title"], True)
    if subtitle.strip():
        text_box(slide, subtitle, 1.02, 3.55, 10.7, 1.0, 20, style["text"])
    if author.strip():
        text_box(slide, author, 1.02, 6.0, 10.5, .55, 15, style["text"])

def generate(slides: list[SlideContent], destination: Path, title: str,
             template: str = "standard", chart_type: str = "column", style: str = "corporate",
             include_cover: bool = True, subtitle: str = "", author: str = "",
             report_type: str = "plan_fact", one_chart_per_slide: bool = False, unit: str = "rub", decimals: int = 2) -> int:
    if unit not in {"rub", "thousand", "million"} or type(decimals) is not int or not 0 <= decimals <= 4:
        raise ValueError("Некорректные единицы измерения или точность округления")
    scale = {"rub": 1, "thousand": 1000, "million": 1000000}[unit]
    unit_label = {"rub": "руб.", "thousand": "тыс. руб.", "million": "млн руб."}[unit]
    def money(value):
        return f"{value / scale:,.{decimals}f}".replace(",", "\u00a0").replace(".", ",")
    if template not in {"standard", "compact"}:
        raise ValueError("Неизвестный шаблон")
    if chart_type not in CHART_TYPES:
        raise ValueError("Неизвестный тип диаграммы")
    if style not in STYLES:
        raise ValueError("Неизвестный стиль презентации")
    theme = STYLES[style]
    prs = Presentation()
    prs.slide_width, prs.slide_height = Inches(13.333), Inches(7.5)
    if include_cover:
        period = slides[0].title if slides else ""
        add_cover(prs, title, subtitle, author, period, theme)
    for item in slides:
        slide = prs.slides.add_slide(prs.slide_layouts[6])
        fill_background(slide, theme["background"])
        text_box(slide, item.title, .6, .35, 12, .75, 25, theme["title"], True)
        accent = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(.6), Inches(1.12), Inches(1.4), Inches(.06))
        accent.fill.solid(); accent.fill.fore_color.rgb = rgb(theme["accent"])
        accent.line.fill.background()
        data = item.data
        item_report_type = item.report_type or report_type
        item_chart_type = item.chart_type or chart_type
        item_single = item.one_chart_per_slide or one_chart_per_slide
        if item_report_type == "plan_fact":
            headers = ["Показатель", "План", "Факт", "Отклонение", "Откл., %"]
            rows = [[str(r.category), money(r.plan), money(r.fact),
                     money(r.deviation), "—" if pd.isna(r.deviation_pct) else f"{r.deviation_pct:.1f}%".replace(".", ",")]
                    for r in data.itertuples()]
        elif item_report_type == "dynamics":
            daily = len(str(data.period.iloc[0])) == 10
            headers = ["Дата" if daily else "Месяц", "План", "Факт", "Изм. к пред. дате, %" if daily else "Изм. к пред. мес., %"]
            rows = [[str(r.period), money(r.plan), money(r.fact),
                     "—" if pd.isna(r.change_pct) else f"{r.change_pct:.1f}%".replace(".", ",")]
                    for r in data.itertuples()]
        elif item_report_type == "expenses":
            headers = ["Статья расходов", "Факт", "Доля, %"]
            rows = [[str(r.category), money(r.fact), f"{r.share_pct:.1f}%".replace(".", ",")]
                    for r in data.itertuples()]
        else:
            raise ValueError("Неизвестный тип отчета")
        text_box(slide, f"Денежные показатели: {unit_label}", .6, 1.22, 7.3, .32, 11, theme["text"])
        row_height = min(.48, 4.65 / max(1, len(rows) + 1))
        table = slide.shapes.add_table(len(rows) + 1, len(headers), Inches(.5), Inches(1.68), Inches(7.3), Inches(row_height * (len(rows) + 1))).table
        widths = {"plan_fact": [1.65, 1.48, 1.48, 1.65, 1.04],
                  "dynamics": [1.35, 1.75, 1.75, 2.45],
                  "expenses": [3.65, 2.15, 1.5]}[item_report_type]
        for column, width in zip(table.columns, widths):
            column.width = Inches(width)
        for row in table.rows:
            row.height = Inches(row_height)
        for j, head in enumerate(headers): table.cell(0, j).text = head
        for i, vals in enumerate(rows, 1):
            for j, val in enumerate(vals): table.cell(i, j).text = val
        for i in range(len(data) + 1):
            for j in range(len(headers)):
                cell = table.cell(i, j)
                cell.margin_top = cell.margin_bottom = Inches(.035)
                cell.margin_left = cell.margin_right = Inches(.06)
                cell.vertical_anchor = MSO_ANCHOR.MIDDLE
                cell.text_frame.word_wrap = True
                cell.fill.solid()
                cell.fill.fore_color.rgb = rgb(theme["header"] if i == 0 else theme["background"])
                for para in cell.text_frame.paragraphs:
                    para.alignment = PP_ALIGN.LEFT if j == 0 else PP_ALIGN.RIGHT
                    para.font.name = "Aptos"
                    para.font.size = Pt(10 if template == "compact" or len(rows) >= 8 else 11)
                    para.font.bold = i == 0
                    para.font.color.rgb = rgb(theme["text"])
        chart_data = CategoryChartData()
        if item_report_type == "dynamics":
            chart_data.categories = data["period"].tolist()
            chart_data.add_series("План", [float(v) / scale for v in data["plan"]])
            chart_data.add_series("Факт", [float(v) / scale for v in data["fact"]])
            selected_chart = XL_CHART_TYPE.LINE
        elif item_report_type == "expenses":
            chart_data.categories = data["category"].tolist()
            amounts = [float(v) for v in data["fact"]]
            total = float(data["total_expenses"].iloc[0])
            remainder = max(0.0, total - sum(amounts))
            if item_single or remainder > max(1e-9, abs(total) * 1e-12):
                chart_data.categories = data["category"].tolist() + ["Прочие расходы"]
                amounts.append(remainder)
            chart_data.add_series("Доля расходов" if item_single else "Расходы", [v / scale for v in amounts])
            selected_chart = XL_CHART_TYPE.PIE
        else:
            chart_data.categories = data["category"].tolist()
            chart_data.add_series("План", [float(v) / scale for v in data["plan"]])
            chart_data.add_series("Факт", [float(v) / scale for v in data["fact"]])
            selected_chart = CHART_TYPES[item_chart_type]
        chart = slide.shapes.add_chart(selected_chart, Inches(8.0), Inches(1.65), Inches(4.8), Inches(4.4), chart_data).chart
        if selected_chart != XL_CHART_TYPE.PIE:
            chart.value_axis.tick_labels.number_format = "#,##0" + ("." + "#" * decimals if decimals else "")
            chart.value_axis.tick_labels.number_format_is_linked = False
            for axis in (chart.value_axis, chart.category_axis):
                axis.tick_labels.font.size = Pt(10)
                axis.tick_labels.font.color.rgb = rgb(theme["text"])
            if selected_chart in (XL_CHART_TYPE.COLUMN_CLUSTERED, XL_CHART_TYPE.BAR_CLUSTERED):
                values = [float(v) for col in ("plan", "fact") for v in data[col]]
                if values and min(values) >= 0:
                    chart.value_axis.minimum_scale = 0
                elif values and max(values) <= 0:
                    chart.value_axis.maximum_scale = 0
        chart.has_legend = True
        chart.legend.font.size = Pt(10)
        chart.legend.font.color.rgb = rgb(theme["text"])
        chart.chart_style = 10 if style == "corporate" else 13 if style == "minimal" else 12
        if selected_chart == XL_CHART_TYPE.PIE:
            for point, color in zip(chart.series[0].points, EXPENSE_COLORS):
                fill = point.format.fill
                fill.solid()
                fill.fore_color.rgb = rgb(color)
            continue
        try:
            chart.plots[0].series[0].format.fill.solid()
            chart.plots[0].series[0].format.fill.fore_color.rgb = rgb(theme["accent"])
            if len(chart.series) > 1:
                chart.plots[0].series[1].format.fill.solid()
                chart.plots[0].series[1].format.fill.fore_color.rgb = rgb(theme["secondary"])
            if selected_chart == XL_CHART_TYPE.LINE:
                for series, color, symbol in zip(
                    chart.series, (theme["accent"], theme["secondary"]),
                    (XL_MARKER_STYLE.CIRCLE, XL_MARKER_STYLE.DIAMOND),
                ):
                    series.format.line.color.rgb = rgb(color)
                    series.marker.style = symbol
                    series.marker.size = 8
                    series.marker.format.fill.solid()
                    series.marker.format.fill.fore_color.rgb = rgb(color)
                    series.marker.format.line.color.rgb = rgb(color)
        except (AttributeError, IndexError):
            pass
    destination.parent.mkdir(parents=True, exist_ok=True)
    prs.save(destination)
    return len(prs.slides)
