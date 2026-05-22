from django.db import models

ROLE_CHOICES = [
    ('Super Admin', 'Super Admin'),
    ('Admin',       'Admin'),
    ('Executive',   'Executive'),
    ('User',        'User'),
]

ALL_PERMISSIONS = [
    'Manage Users',
    'Create Users',
    'Delete Users',
    'Block Users',
    'New Joinee',
    'View Reports',
    'Manage SaaS',
    'Access Control',
]

class RolePermission(models.Model):
    """
    Stores which permissions are enabled for each role.
    Super Admin always has full access (enforced in serializer/view).
    """
    role        = models.CharField(max_length=20, choices=ROLE_CHOICES, unique=True)
    permissions = models.JSONField(default=list)   # list of permission strings
    full_access = models.BooleanField(default=False)

    def __str__(self):
        return f'{self.role} — {self.permissions}'
