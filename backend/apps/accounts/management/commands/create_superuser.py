import os
from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model


class Command(BaseCommand):
    help = 'Create a superuser from environment variables if none exists (safe to run multiple times)'

    def handle(self, *args, **options):
        User = get_user_model()

        email = os.environ.get('SUPERUSER_EMAIL')
        username = os.environ.get('SUPERUSER_USERNAME', 'admin')
        password = os.environ.get('SUPERUSER_PASSWORD')
        first_name = os.environ.get('SUPERUSER_FIRST_NAME', '')
        last_name = os.environ.get('SUPERUSER_LAST_NAME', '')

        if not email or not password:
            self.stdout.write(self.style.WARNING(
                'SUPERUSER_EMAIL or SUPERUSER_PASSWORD env vars not set. Skipping superuser creation.'
            ))
            return

        if User.objects.filter(is_superuser=True).exists():
            self.stdout.write(self.style.WARNING('Superuser already exists. Skipping.'))
            return

        User.objects.create_superuser(
            email=email,
            username=username,
            password=password,
            first_name=first_name,
            last_name=last_name,
            role='admin',
        )
        self.stdout.write(self.style.SUCCESS(f'Superuser created: {email}'))