import { render, screen, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, test, expect, vi, beforeEach } from 'vitest';
import axios from 'axios';
import Sidebar from '../components/Sidebar';

vi.mock('axios');

function createMockSocket() {
  const handlers = {};
  return {
    on: vi.fn((event, cb) => {
      handlers[event] = cb;
    }),
    off: vi.fn(),
    emitEvent: (event, payload) => {
      if (handlers[event]) {
        handlers[event](payload);
      }
    },
  };
}

describe('Sidebar Component', () => {
  const mockUsers = [
    { _id: 'u1', name: 'Alice', image: '', unreadCount: 0 },
    { _id: 'u2', name: 'Bob', image: '', unreadCount: 2 },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
    axios.get.mockResolvedValue({ data: { users: mockUsers } });
  });

  test('renders fetched users and filters them by search input', async () => {
    const socket = createMockSocket();
    render(
      <MemoryRouter>
        <Sidebar
          socket={socket}
          onSelectUser={vi.fn()}
          setReceiverId={vi.fn()}
          setMessages={vi.fn()}
          activeReceiverId={null}
          currentUser={{ name: 'Me', email: 'me@test.com' }}
          onOpenSettings={vi.fn()}
        />
      </MemoryRouter>
    );

    expect(await screen.findByText('Alice')).toBeInTheDocument();
    expect(screen.getByText('Bob')).toBeInTheDocument();

    const searchInput = screen.getByPlaceholderText('Search');
    await userEvent.type(searchInput, 'ali');

    expect(screen.getByText('Alice')).toBeInTheDocument();
    expect(screen.queryByText('Bob')).not.toBeInTheDocument();
  });

  test('increments unread count on newMessage and resets it when selecting user', async () => {
    const socket = createMockSocket();
    const onSelectUser = vi.fn();
    const setReceiverId = vi.fn();
    const setMessages = vi.fn();

    render(
      <MemoryRouter>
        <Sidebar
          socket={socket}
          onSelectUser={onSelectUser}
          setReceiverId={setReceiverId}
          setMessages={setMessages}
          activeReceiverId={null}
          currentUser={{ name: 'Me', email: 'me@test.com' }}
          onOpenSettings={vi.fn()}
        />
      </MemoryRouter>
    );

    await screen.findByText('Alice');

    // Simulate incoming message from Alice while no chat is active
    act(() => {
      socket.emitEvent('newMessage', { sender: 'u1', content: 'Hey!' });
    });

    await waitFor(() => {
      expect(screen.getByText('1')).toBeInTheDocument();
    });

    // Clicking Alice selects her and clears her unread badge
    await userEvent.click(screen.getByText('Alice'));
    expect(setMessages).toHaveBeenCalledWith([]);
    expect(setReceiverId).toHaveBeenCalledWith('u1');
    expect(onSelectUser).toHaveBeenCalledWith(expect.objectContaining({ _id: 'u1', name: 'Alice' }));
    expect(screen.queryByText('1')).not.toBeInTheDocument();
  });
});
