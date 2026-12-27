FROM python:3.13-slim
WORKDIR /virgilio
COPY servidor/requirements.txt servidor/
RUN pip install --no-cache-dir -r servidor/requirements.txt
COPY index.html ./
COPY js js
COPY css css
COPY assets assets
COPY widget widget
COPY servidor servidor
RUN useradd --system virgilio
USER virgilio
EXPOSE 8000
CMD ["uvicorn", "servidor.app.main:app", "--host", "0.0.0.0", "--port", "8000"]
