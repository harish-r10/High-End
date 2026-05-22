from django.db import models

STATUS_CHOICES = [('active','Active'), ('inactive','Inactive')]
ROLE_CHOICES   = [
    ('Super Admin','Super Admin'),
    ('Admin','Admin'),
    ('User','User'),
    ('Executive','Executive'),
]

class HRUser(models.Model):
    name    = models.CharField(max_length=120)
    email   = models.EmailField(unique=True)
    phone   = models.CharField(max_length=30, blank=True, default='')
    role    = models.CharField(max_length=20, choices=ROLE_CHOICES, default='User')
    dept    = models.CharField(max_length=80, blank=True, default='')
    status  = models.CharField(max_length=10, choices=STATUS_CHOICES, default='active')
    joined  = models.DateField(null=True, blank=True)
    photo   = models.ImageField(upload_to='user_photos/', null=True, blank=True)
    created = models.DateTimeField(auto_now_add=True)
    updated = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created']

    def __str__(self):
        return self.name


class HRUserAttr(models.Model):
    """Custom key-value attributes per HR user."""
    user  = models.ForeignKey(HRUser, on_delete=models.CASCADE, related_name='attrs')
    key   = models.CharField(max_length=100)
    value = models.CharField(max_length=255, blank=True, default='')
    order = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ['order', 'id']

    def __str__(self):
        return f'{self.user.name} — {self.key}'


class HRUserFile(models.Model):
    """File links per HR user."""
    user  = models.ForeignKey(HRUser, on_delete=models.CASCADE, related_name='files')
    title = models.CharField(max_length=200, blank=True, default='Untitled')
    url   = models.CharField(max_length=2000)

    def __str__(self):
        return f'{self.user.name} — {self.title}'
