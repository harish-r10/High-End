from django.db import models
from django.contrib.auth.models import User

ROLE_CHOICES = [
    ('Super Admin', 'Super Admin'),
    ('Admin',       'Admin'),
    ('Executive',   'Executive'),
    ('User',        'User'),
]

class Profile(models.Model):
    user         = models.OneToOneField(User, on_delete=models.CASCADE, related_name='profile')
    role         = models.CharField(max_length=20, choices=ROLE_CHOICES, default='User')
    is_suspended = models.BooleanField(default=False)   # suspended users cannot log in

    def __str__(self):
        status = '  [SUSPENDED]' if self.is_suspended else ''
        return f'{self.user.get_full_name()} — {self.role}{status}'