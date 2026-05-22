from django.db import models

CURRENCY_CHOICES = [('$', 'USD'), ('₹', 'INR')]

class CustomColumn(models.Model):
    """Shared column definitions for the SaaS table."""
    name    = models.CharField(max_length=100, unique=True)
    created = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['created']

    def __str__(self):
        return self.name


class Tool(models.Model):
    """A SaaS tool entry."""
    name     = models.CharField(max_length=120)
    category = models.CharField(max_length=80, blank=True, default='')
    freq     = models.CharField(max_length=50, blank=True, default='Monthly')
    cost     = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    currency = models.CharField(max_length=3, choices=CURRENCY_CHOICES, default='$')
    seats    = models.PositiveIntegerField(default=1)
    owner    = models.CharField(max_length=80, blank=True, default='')
    created  = models.DateTimeField(auto_now_add=True)
    updated  = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created']

    def __str__(self):
        return self.name


class ToolAttr(models.Model):
    """Value of a custom column for a specific tool."""
    tool   = models.ForeignKey(Tool, on_delete=models.CASCADE, related_name='attrs')
    column = models.ForeignKey(CustomColumn, on_delete=models.CASCADE, related_name='values')
    value  = models.CharField(max_length=500, blank=True, default='')

    class Meta:
        unique_together = ('tool', 'column')

    def __str__(self):
        return f'{self.tool.name} — {self.column.name}: {self.value}'
