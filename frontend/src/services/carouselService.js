import api from './api';

const carouselService = {
  getCarouselsByUser: async (userId) => {
    const response = await api.get(`/carousels/user/${userId}`);
    return response.data;
  },

  getCarouselById: async (id) => {
    const response = await api.get(`/carousels/${id}`);
    return response.data;
  },

  createCarousel: async (carouselData) => {
    const response = await api.post('/carousels', carouselData);
    return response.data;
  },

  updateCarousel: async (id, carouselData) => {
    const response = await api.put(`/carousels/${id}`, carouselData);
    return response.data;
  },

  deleteCarousel: async (id) => {
    await api.delete(`/carousels/${id}`);
  },

  exportPdfUrl: (carouselId, userId) => {
    return `http://localhost:8080/api/exports/pdf/${carouselId}?userId=${userId}`;
  }
};

export default carouselService;
