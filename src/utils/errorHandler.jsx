export const handleApiError = (error) => {
    console.error('API Error:', error);
    
    if (error.response) {
      if (error.response.status === 401) {
        localStorage.removeItem('token');
        window.location.href = '/login';
        return 'Session expired. Please login again.';
      }
      
      if (error.response.status === 403) {
        return 'You do not have permission to perform this action.';
      }
      
      if (error.response.status === 404) {
        return 'The requested resource was not found.';
      }
      
      if (error.response.status >= 500) {
        return 'Server error. Please try again later.';
      }
      
      return error.response.data?.message || 'An error occurred.';
    }
    
    if (error.request) {
      return 'No response from server. Please check your internet connection.';
    }
    
    return 'An error occurred. Please try again.';
  };