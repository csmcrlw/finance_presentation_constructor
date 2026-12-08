import os
import smtplib
import ssl
from email.message import EmailMessage
from urllib.parse import urlencode
from fastapi import HTTPException

def send_link(recipient, purpose, token):
    sender = os.getenv('SMTP_USER', '')
    password = os.getenv('SMTP_PASSWORD', '')
    if not sender or not password:
        raise HTTPException(503, 'Отправка почты не настроена')
    url = os.getenv('APP_PUBLIC_URL', 'http://localhost:8000').rstrip('/')
    link = url + '/#' + urlencode({'action': purpose, 'token': token})
    msg = EmailMessage()
    msg['From'] = sender
    msg['To'] = recipient
    msg['Subject'] = 'Подтверждение почты' if purpose == 'verify' else 'Восстановление пароля'
    msg.set_content('Откройте ссылку в течение 30 минут: ' + link + '\nЕсли вы не запрашивали письмо, проигнорируйте его.')
    try:
        with smtplib.SMTP(os.getenv('SMTP_HOST', 'smtp.gmail.com'), int(os.getenv('SMTP_PORT', '587')), timeout=15) as smtp:
            smtp.starttls(context=ssl.create_default_context())
            smtp.login(sender, password)
            smtp.send_message(msg)
    except (OSError, smtplib.SMTPException):
        raise HTTPException(503, 'Не удалось отправить письмо. Повторите позже.')
