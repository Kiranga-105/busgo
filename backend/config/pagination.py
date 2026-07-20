from rest_framework.pagination import PageNumberPagination


class StandardResultsSetPagination(PageNumberPagination):
    """
    Custom pagination that allows the client to override page size via ?page_size=N.
    Default: 20 records/page. Max: 1000 records/page.
    """
    page_size = 20
    page_size_query_param = 'page_size'
    max_page_size = 1000